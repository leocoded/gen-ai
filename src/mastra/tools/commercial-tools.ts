import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import {
  PRODUCTS,
  CUSTOMERS,
  findProduct,
  findCustomer,
  getAvailableStock,
  generateOrderId,
  DISCOUNT_TIERS,
  TAX_RATE,
  Product,
  Customer,
  OrderItem,
  Order,
} from '../data/mock-data';

// ========================================
// PRODUCT AVAILABILITY TOOL
// ========================================

export const checkProductAvailabilityTool = createTool({
  id: 'check-product-availability',
  description:
    'Check the availability of products in inventory. Returns stock levels, availability status, and estimated restock dates if out of stock.',
  inputSchema: z.object({
    product_identifier: z
      .string()
      .describe('Product name, ID, or SKU to check'),
    quantity: z
      .number()
      .positive()
      .describe('Quantity needed')
      .default(1),
  }),
  outputSchema: z.object({
    product_id: z.string(),
    product_name: z.string(),
    sku: z.string(),
    price: z.number(),
    available: z.boolean(),
    current_stock: z.number(),
    available_stock: z.number(),
    reserved_stock: z.number(),
    requested_quantity: z.number(),
    can_fulfill: z.boolean(),
    estimated_restock_date: z.string().optional(),
    warehouse_location: z.string(),
    lead_time_days: z.number(),
    message: z.string(),
  }),
  execute: async ({ context }) => {
    const { product_identifier, quantity } = context;

    // Find product
    const product = findProduct(product_identifier);

    if (!product) {
      throw new Error(
        `Product not found: ${product_identifier}. Please check the product name, ID, or SKU.`
      );
    }

    const availableStock = getAvailableStock(product);
    const canFulfill = availableStock >= quantity;
    const isInStock = availableStock > 0;

    let message = '';
    let estimatedRestockDate: string | undefined;

    if (canFulfill) {
      message = `✓ Product is available. ${availableStock} units in stock at ${product.warehouse_location} warehouse.`;
    } else if (isInStock) {
      message = `⚠ Partial availability. Only ${availableStock} units available, but ${quantity} requested.`;
    } else {
      const restockDate = new Date();
      restockDate.setDate(restockDate.getDate() + product.lead_time_days);
      estimatedRestockDate = restockDate.toISOString().split('T')[0];
      message = `✗ Out of stock. Expected restock date: ${estimatedRestockDate} (${product.lead_time_days} days lead time).`;
    }

    return {
      product_id: product.id,
      product_name: product.name,
      sku: product.sku,
      price: product.price,
      available: isInStock,
      current_stock: product.stock_quantity,
      available_stock: availableStock,
      reserved_stock: product.reserved_quantity,
      requested_quantity: quantity,
      can_fulfill: canFulfill,
      estimated_restock_date: estimatedRestockDate,
      warehouse_location: product.warehouse_location,
      lead_time_days: product.lead_time_days,
      message,
    };
  },
});

// ========================================
// PURCHASE ORDER CREATION TOOL
// ========================================

export const createPurchaseOrderTool = createTool({
  id: 'create-purchase-order',
  description:
    'Create a complete purchase order for a customer with line items, pricing, discounts, payment terms, and shipping details.',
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
    shipping_address: z
      .object({
        street: z.string(),
        city: z.string(),
        state: z.string(),
        zip: z.string(),
        country: z.string(),
      })
      .optional()
      .describe('Custom shipping address (uses customer default if omitted)'),
    special_instructions: z
      .string()
      .optional()
      .describe('Special delivery or order instructions'),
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
    discount_tier: z.string(),
    shipping_address: z.object({
      street: z.string(),
      city: z.string(),
      state: z.string(),
      zip: z.string(),
      country: z.string(),
    }),
    special_instructions: z.string().optional(),
    status: z.string(),
    warnings: z.array(z.string()).optional(),
  }),
  execute: async ({ context }) => {
    const {
      customer_identifier,
      products,
      shipping_address,
      special_instructions,
    } = context;

    // Find customer
    const customer = findCustomer(customer_identifier);
    if (!customer) {
      throw new Error(
        `Customer not found: ${customer_identifier}. Please verify customer name, ID, or email.`
      );
    }

    // Process line items
    const orderItems: OrderItem[] = [];
    const warnings: string[] = [];
    let subtotal = 0;

    for (const item of products) {
      const product = findProduct(item.product_identifier);

      if (!product) {
        throw new Error(
          `Product not found: ${item.product_identifier}. Please check the product identifier.`
        );
      }

      const availableStock = getAvailableStock(product);

      // Check stock availability
      if (availableStock < item.quantity) {
        warnings.push(
          `Warning: ${product.name} - Only ${availableStock} units available, but ${item.quantity} requested. Order may be backordered.`
        );
      }

      const discountPercent = DISCOUNT_TIERS[customer.discount_tier];
      const lineSubtotal = product.price * item.quantity;
      const lineDiscount = (lineSubtotal * discountPercent) / 100;
      const lineTotal = lineSubtotal - lineDiscount;

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        unit_price: product.price,
        discount_percent: discountPercent,
        line_total: lineTotal,
      });

      subtotal += lineSubtotal;
    }

    // Calculate totals
    const discountAmount = (subtotal * DISCOUNT_TIERS[customer.discount_tier]) / 100;
    const subtotalAfterDiscount = subtotal - discountAmount;
    const taxAmount = subtotalAfterDiscount * TAX_RATE;
    const shippingCost = calculateShippingCost(
      customer,
      shipping_address || customer.shipping_address
    );
    const total = subtotalAfterDiscount + taxAmount + shippingCost;

    // Generate order
    const orderId = generateOrderId();
    const orderDate = new Date().toISOString().split('T')[0];

    return {
      order_id: orderId,
      customer_id: customer.id,
      customer_name: customer.name,
      order_date: orderDate,
      items: orderItems,
      subtotal: parseFloat(subtotal.toFixed(2)),
      discount_amount: parseFloat(discountAmount.toFixed(2)),
      tax_amount: parseFloat(taxAmount.toFixed(2)),
      shipping_cost: parseFloat(shippingCost.toFixed(2)),
      total: parseFloat(total.toFixed(2)),
      payment_terms: customer.payment_terms,
      discount_tier: customer.discount_tier,
      shipping_address: shipping_address || customer.shipping_address,
      special_instructions,
      status: 'pending',
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  },
});

// ========================================
// DELIVERY TIME CALCULATOR TOOL
// ========================================

export const calculateDeliveryTimeTool = createTool({
  id: 'calculate-delivery-time',
  description:
    'Calculate estimated delivery date and shipping method based on customer location, product availability, and warehouse locations.',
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
      .describe('Array of products to ship'),
    order_date: z
      .string()
      .optional()
      .describe('Order date (defaults to today)'),
    shipping_address: z
      .object({
        city: z.string(),
        state: z.string(),
      })
      .optional()
      .describe('Shipping address (uses customer default if omitted)'),
  }),
  outputSchema: z.object({
    estimated_delivery_date: z.string(),
    delivery_window: z.string(),
    shipping_method: z.string(),
    total_transit_days: z.number(),
    processing_days: z.number(),
    shipping_days: z.number(),
    details: z.array(
      z.object({
        product_name: z.string(),
        warehouse_location: z.string(),
        lead_time_days: z.number(),
        in_stock: z.boolean(),
      })
    ),
    notes: z.array(z.string()).optional(),
  }),
  execute: async ({ context }) => {
    const {
      customer_identifier,
      products,
      order_date,
      shipping_address,
    } = context;

    // Find customer
    const customer = findCustomer(customer_identifier);
    if (!customer) {
      throw new Error(
        `Customer not found: ${customer_identifier}. Please verify customer identifier.`
      );
    }

    const shippingLocation =
      shipping_address || customer.shipping_address;

    // Process products and find longest lead time
    const productDetails: Array<{
      product_name: string;
      warehouse_location: string;
      lead_time_days: number;
      in_stock: boolean;
    }> = [];

    let maxLeadTime = 0;
    const notes: string[] = [];

    for (const item of products) {
      const product = findProduct(item.product_identifier);

      if (!product) {
        throw new Error(
          `Product not found: ${item.product_identifier}`
        );
      }

      const availableStock = getAvailableStock(product);
      const inStock = availableStock >= item.quantity;

      productDetails.push({
        product_name: product.name,
        warehouse_location: product.warehouse_location,
        lead_time_days: product.lead_time_days,
        in_stock: inStock,
      });

      if (!inStock) {
        const backorderDays = product.lead_time_days + 7; // Add extra time for backorder
        maxLeadTime = Math.max(maxLeadTime, backorderDays);
        notes.push(
          `${product.name} is backordered. Additional ${backorderDays} days required.`
        );
      } else {
        maxLeadTime = Math.max(maxLeadTime, product.lead_time_days);
      }
    }

    // Calculate shipping days based on distance
    const shippingDays = calculateShippingDays(
      productDetails[0]?.warehouse_location || 'New York',
      shippingLocation.state
    );

    // Determine shipping method
    const shippingMethod = determineShippingMethod(
      customer.discount_tier,
      shippingDays
    );

    // Calculate total transit time
    const processingDays = maxLeadTime;
    const totalTransitDays = processingDays + shippingDays;

    // Calculate delivery date
    const startDate = order_date ? new Date(order_date) : new Date();
    const deliveryDate = new Date(startDate);
    deliveryDate.setDate(deliveryDate.getDate() + totalTransitDays);

    // Calculate delivery window
    const windowStart = totalTransitDays;
    const windowEnd = totalTransitDays + 2;
    const deliveryWindow = `${windowStart}-${windowEnd} business days`;

    return {
      estimated_delivery_date: deliveryDate.toISOString().split('T')[0],
      delivery_window: deliveryWindow,
      shipping_method: shippingMethod,
      total_transit_days: totalTransitDays,
      processing_days: processingDays,
      shipping_days: shippingDays,
      details: productDetails,
      notes: notes.length > 0 ? notes : undefined,
    };
  },
});

// ========================================
// HELPER FUNCTIONS
// ========================================

function calculateShippingCost(
  customer: Customer,
  shippingAddress: Customer['shipping_address']
): number {
  // Premium customers get free shipping
  if (customer.discount_tier === 'Platinum') {
    return 0;
  }

  // Gold customers get reduced shipping
  if (customer.discount_tier === 'Gold') {
    return 15;
  }

  // Standard shipping cost based on distance
  // Simplified: same state = $10, different state = $25
  return 25;
}

function calculateShippingDays(
  warehouseLocation: string,
  destinationState: string
): number {
  // Simplified distance calculation
  const warehouseStates: Record<string, string> = {
    'New York': 'NY',
    'Los Angeles': 'CA',
    'Chicago': 'IL',
    'Dallas': 'TX',
    'Miami': 'FL',
  };

  const warehouseState = warehouseStates[warehouseLocation] || 'NY';

  // Same state: 1-2 days
  if (warehouseState === destinationState) {
    return 2;
  }

  // Adjacent states: 3-4 days
  const adjacentStates: Record<string, string[]> = {
    NY: ['NJ', 'PA', 'CT', 'MA', 'VT'],
    CA: ['NV', 'OR', 'AZ'],
    IL: ['IN', 'WI', 'IA', 'MO'],
    TX: ['OK', 'LA', 'NM', 'AR'],
    FL: ['GA', 'AL'],
  };

  if (adjacentStates[warehouseState]?.includes(destinationState)) {
    return 4;
  }

  // Cross-country: 5-7 days
  return 6;
}

function determineShippingMethod(
  discountTier: string,
  shippingDays: number
): string {
  if (discountTier === 'Platinum') {
    return 'Express (Free)';
  }

  if (shippingDays <= 2) {
    return 'Local Delivery';
  }

  if (shippingDays <= 4) {
    return 'Regional Ground';
  }

  return 'Standard Ground';
}


