import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import {
  findCustomer,
  findProduct,
  getAvailableStock,
} from '../data/mock-data';

// ========================================
// STEP 1: VALIDATE CUSTOMER AND PRODUCTS
// ========================================

const validateOrderStep = createStep({
  id: 'validate-order',
  description:
    'Validates customer information and checks product availability before creating order',
  inputSchema: z.object({
    customer_identifier: z
      .string()
      .describe('Customer name, ID, or email'),
    products: z
      .array(
        z.object({
          product_identifier: z.string(),
          quantity: z.number().positive(),
        })
      )
      .min(1),
  }),
  outputSchema: z.object({
    customer_id: z.string(),
    customer_name: z.string(),
    customer_email: z.string(),
    discount_tier: z.string(),
    payment_terms: z.string(),
    products: z.array(
      z.object({
        product_id: z.string(),
        product_name: z.string(),
        quantity: z.number(),
        available: z.boolean(),
        available_stock: z.number(),
      })
    ),
    validation_passed: z.boolean(),
    warnings: z.array(z.string()),
  }),
  execute: async ({ inputData }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    const { customer_identifier, products } = inputData;

    // Validate customer
    const customer = findCustomer(customer_identifier);
    if (!customer) {
      throw new Error(
        `Customer not found: ${customer_identifier}. Please provide a valid customer name, ID, or email.`
      );
    }

    // Validate products and check availability
    const validatedProducts: Array<{
      product_id: string;
      product_name: string;
      quantity: number;
      available: boolean;
      available_stock: number;
    }> = [];

    const warnings: string[] = [];
    let allAvailable = true;

    for (const item of products) {
      const product = findProduct(item.product_identifier);

      if (!product) {
        throw new Error(
          `Product not found: ${item.product_identifier}. Please verify the product identifier.`
        );
      }

      const availableStock = getAvailableStock(product);
      const available = availableStock >= item.quantity;

      if (!available) {
        allAvailable = false;
        warnings.push(
          `${product.name}: Only ${availableStock} units available, but ${item.quantity} requested.`
        );
      }

      validatedProducts.push({
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        available,
        available_stock: availableStock,
      });
    }

    return {
      customer_id: customer.id,
      customer_name: customer.name,
      customer_email: customer.email,
      discount_tier: customer.discount_tier,
      payment_terms: customer.payment_terms,
      products: validatedProducts,
      validation_passed: allAvailable,
      warnings,
    };
  },
});

// ========================================
// STEP 2: CREATE PURCHASE ORDER
// ========================================

const createOrderStep = createStep({
  id: 'create-order',
  description: 'Creates a complete purchase order with pricing and discounts',
  inputSchema: z.object({
    customer_id: z.string(),
    customer_name: z.string(),
    products: z.array(
      z.object({
        product_id: z.string(),
        product_name: z.string(),
        quantity: z.number(),
      })
    ),
  }),
  outputSchema: z.object({
    order_id: z.string(),
    customer_id: z.string(),
    customer_name: z.string(),
    order_date: z.string(),
    items: z.array(
      z.object({
        product_id: z.string(),
        product_name: z.string(),
        quantity: z.number(),
        unit_price: z.number(),
        discount_percent: z.number(),
        line_total: z.number(),
      })
    ),
    subtotal: z.number(),
    discount_amount: z.number(),
    tax_amount: z.number(),
    shipping_cost: z.number(),
    total: z.number(),
    payment_terms: z.string(),
  }),
  execute: async ({ inputData, mastra }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    // Use the commercial agent's tool to create the order
    const agent = mastra?.getAgent('commercialAgent');
    if (!agent) {
      throw new Error('Commercial agent not found');
    }

    // Convert products to tool input format
    const productsForTool = inputData.products.map((p) => ({
      product_identifier: p.product_id,
      quantity: p.quantity,
    }));

    // Call the create purchase order tool
    const tools = agent.tools;
    const createOrderTool = tools.createPurchaseOrderTool;

    if (!createOrderTool) {
      throw new Error('Create purchase order tool not found');
    }

    const orderResult = await createOrderTool.execute({
      context: {
        customer_identifier: inputData.customer_id,
        products: productsForTool,
      },
    });

    return {
      order_id: orderResult.order_id,
      customer_id: orderResult.customer_id,
      customer_name: orderResult.customer_name,
      order_date: orderResult.order_date,
      items: orderResult.items,
      subtotal: orderResult.subtotal,
      discount_amount: orderResult.discount_amount,
      tax_amount: orderResult.tax_amount,
      shipping_cost: orderResult.shipping_cost,
      total: orderResult.total,
      payment_terms: orderResult.payment_terms,
    };
  },
});

// ========================================
// STEP 3: CALCULATE DELIVERY TIMES
// ========================================

const calculateDeliveryStep = createStep({
  id: 'calculate-delivery',
  description:
    'Calculates estimated delivery date based on customer location and product availability',
  inputSchema: z.object({
    customer_id: z.string(),
    products: z.array(
      z.object({
        product_id: z.string(),
        quantity: z.number(),
      })
    ),
    order_date: z.string(),
  }),
  outputSchema: z.object({
    estimated_delivery_date: z.string(),
    delivery_window: z.string(),
    shipping_method: z.string(),
    total_transit_days: z.number(),
    processing_days: z.number(),
    shipping_days: z.number(),
  }),
  execute: async ({ inputData, mastra }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    const agent = mastra?.getAgent('commercialAgent');
    if (!agent) {
      throw new Error('Commercial agent not found');
    }

    // Call the delivery calculator tool
    const tools = agent.tools;
    const deliveryTool = tools.calculateDeliveryTimeTool;

    if (!deliveryTool) {
      throw new Error('Calculate delivery time tool not found');
    }

    const productsForTool = inputData.products.map((p) => ({
      product_identifier: p.product_id,
      quantity: p.quantity,
    }));

    const deliveryResult = await deliveryTool.execute({
      context: {
        customer_identifier: inputData.customer_id,
        products: productsForTool,
        order_date: inputData.order_date,
      },
    });

    return {
      estimated_delivery_date: deliveryResult.estimated_delivery_date,
      delivery_window: deliveryResult.delivery_window,
      shipping_method: deliveryResult.shipping_method,
      total_transit_days: deliveryResult.total_transit_days,
      processing_days: deliveryResult.processing_days,
      shipping_days: deliveryResult.shipping_days,
    };
  },
});

// ========================================
// STEP 4: GENERATE ORDER SUMMARY
// ========================================

const generateSummaryStep = createStep({
  id: 'generate-summary',
  description:
    'Generates a professional order summary using the commercial agent',
  inputSchema: z.object({
    order_id: z.string(),
    customer_name: z.string(),
    order_date: z.string(),
    items: z.array(
      z.object({
        product_name: z.string(),
        quantity: z.number(),
        unit_price: z.number(),
        line_total: z.number(),
      })
    ),
    subtotal: z.number(),
    discount_amount: z.number(),
    tax_amount: z.number(),
    shipping_cost: z.number(),
    total: z.number(),
    payment_terms: z.string(),
    estimated_delivery_date: z.string(),
    delivery_window: z.string(),
    shipping_method: z.string(),
    warnings: z.array(z.string()),
  }),
  outputSchema: z.object({
    summary: z.string(),
  }),
  execute: async ({ inputData, mastra }) => {
    if (!inputData) {
      throw new Error('Input data not found');
    }

    const agent = mastra?.getAgent('commercialAgent');
    if (!agent) {
      throw new Error('Commercial agent not found');
    }

    // Create a detailed prompt for the agent
    const warningsText =
      inputData.warnings.length > 0
        ? `\n\n⚠️  INVENTORY WARNINGS:\n${inputData.warnings.join('\n')}`
        : '';

    const prompt = `
Please create a professional order summary for the following purchase order:

📋 ORDER DETAILS
Order ID: ${inputData.order_id}
Customer: ${inputData.customer_name}
Order Date: ${inputData.order_date}
Payment Terms: ${inputData.payment_terms}

📦 ITEMS ORDERED
${inputData.items
  .map(
    (item, index) =>
      `${index + 1}. ${item.product_name}
   Quantity: ${item.quantity}
   Unit Price: $${item.unit_price.toFixed(2)}
   Line Total: $${item.line_total.toFixed(2)}`
  )
  .join('\n\n')}

💰 ORDER TOTALS
Subtotal: $${inputData.subtotal.toFixed(2)}
Discount: -$${inputData.discount_amount.toFixed(2)}
Tax (9%): $${inputData.tax_amount.toFixed(2)}
Shipping: $${inputData.shipping_cost.toFixed(2)}
---
TOTAL: $${inputData.total.toFixed(2)}

🚚 DELIVERY INFORMATION
Estimated Delivery: ${inputData.estimated_delivery_date}
Delivery Window: ${inputData.delivery_window}
Shipping Method: ${inputData.shipping_method}
${warningsText}

Please format this as a clear, professional order confirmation that can be sent to the customer. Use appropriate formatting with sections, and maintain a professional tone.
`;

    const response = await agent.stream([
      {
        role: 'user',
        content: prompt,
      },
    ]);

    let summaryText = '';
    for await (const chunk of response.textStream) {
      process.stdout.write(chunk);
      summaryText += chunk;
    }

    return {
      summary: summaryText,
    };
  },
});

// ========================================
// COMPLETE WORKFLOW
// ========================================

export const commercialWorkflow = createWorkflow({
  id: 'commercial-order-workflow',
  inputSchema: z.object({
    customer_identifier: z
      .string()
      .describe('Customer name, ID, or email'),
    products: z
      .array(
        z.object({
          product_identifier: z.string().describe('Product name, ID, or SKU'),
          quantity: z.number().positive().describe('Quantity to order'),
        })
      )
      .min(1)
      .describe('Array of products to order'),
  }),
  outputSchema: z.object({
    order_id: z.string(),
    summary: z.string(),
    validation: z.object({
      passed: z.boolean(),
      warnings: z.array(z.string()),
    }),
    order: z.object({
      customer_name: z.string(),
      total: z.number(),
      payment_terms: z.string(),
    }),
    delivery: z.object({
      estimated_date: z.string(),
      delivery_window: z.string(),
      shipping_method: z.string(),
    }),
  }),
})
  .then(validateOrderStep)
  .then(async ({ previousResults }) => {
    const validation = previousResults.validateOrderStep;
    return createOrderStep.execute({
      inputData: {
        customer_id: validation.customer_id,
        customer_name: validation.customer_name,
        products: validation.products.map((p) => ({
          product_id: p.product_id,
          product_name: p.product_name,
          quantity: p.quantity,
        })),
      },
    });
  })
  .then(async ({ previousResults }) => {
    const order = previousResults.createOrderStep;
    return calculateDeliveryStep.execute({
      inputData: {
        customer_id: order.customer_id,
        products: order.items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
        order_date: order.order_date,
      },
    });
  })
  .then(async ({ previousResults }) => {
    const validation = previousResults.validateOrderStep;
    const order = previousResults.createOrderStep;
    const delivery = previousResults.calculateDeliveryStep;

    return generateSummaryStep.execute({
      inputData: {
        order_id: order.order_id,
        customer_name: order.customer_name,
        order_date: order.order_date,
        items: order.items,
        subtotal: order.subtotal,
        discount_amount: order.discount_amount,
        tax_amount: order.tax_amount,
        shipping_cost: order.shipping_cost,
        total: order.total,
        payment_terms: order.payment_terms,
        estimated_delivery_date: delivery.estimated_delivery_date,
        delivery_window: delivery.delivery_window,
        shipping_method: delivery.shipping_method,
        warnings: validation.warnings,
      },
    });
  })
  .commit();

// Export the final result transformation
commercialWorkflow.outputTransformer = async ({ results }) => {
  const validation = results.validateOrderStep;
  const order = results.createOrderStep;
  const delivery = results.calculateDeliveryStep;
  const summary = results.generateSummaryStep;

  return {
    order_id: order.order_id,
    summary: summary.summary,
    validation: {
      passed: validation.validation_passed,
      warnings: validation.warnings,
    },
    order: {
      customer_name: order.customer_name,
      total: order.total,
      payment_terms: order.payment_terms,
    },
    delivery: {
      estimated_date: delivery.estimated_delivery_date,
      delivery_window: delivery.delivery_window,
      shipping_method: delivery.shipping_method,
    },
  };
};

