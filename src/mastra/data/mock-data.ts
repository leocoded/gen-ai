// Mock data for MediSupply commercial sales agent
// Medical supply chain distribution system
// Structured for easy migration to relational DB or RAG system

export type DiscountTier =
  | "Básico"
  | "Preferencial"
  | "Corporativo"
  | "Estratégico";
export type PaymentTerms =
  | "Net 30"
  | "Net 60"
  | "Net 90"
  | "Contado"
  | "Prepago";
export type OrderStatus =
  | "pendiente"
  | "confirmado"
  | "procesando"
  | "enviado"
  | "entregado"
  | "cancelado";
export type WarehouseLocation =
  | "Bogotá"
  | "Lima"
  | "Quito"
  | "Ciudad de México"
  | "Medellín";
export type ProductCategory =
  | "Medicamentos"
  | "Equipo Biomédico"
  | "Insumos Médicos"
  | "Reactivos de Laboratorio"
  | "Cadena de Frío";
export type CustomerType =
  | "Hospital"
  | "Laboratorio"
  | "Centro Diagnóstico"
  | "Clínica"
  | "Instituto de Salud";

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  price: number; // USD
  stock_quantity: number;
  reserved_quantity: number;
  lead_time_days: number;
  warehouse_location: WarehouseLocation;
  sku: string;
  // Medical-specific fields
  requires_cold_chain: boolean;
  temperature_range?: string;
  expiration_date?: string;
  lot_number?: string;
  regulatory_approval: string[];
  min_order_quantity: number;
}

export interface Customer {
  id: string;
  name: string;
  customer_type: CustomerType;
  email: string;
  phone: string;
  shipping_address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  billing_address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  payment_terms: PaymentTerms;
  discount_tier: DiscountTier;
  order_history: string[]; // Array of order IDs
  credit_limit: number;
  notes: string;
  // Medical-specific fields
  license_number: string;
  has_cold_storage: boolean;
  priority_customer: boolean;
  average_monthly_orders: number;
}

export interface OrderItem {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  line_total: number;
}

export interface Order {
  order_id: string;
  customer_id: string;
  customer_name: string;
  order_date: string;
  items: OrderItem[];
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  shipping_cost: number;
  total: number;
  payment_terms: PaymentTerms;
  shipping_address: Customer["shipping_address"];
  estimated_delivery_date: string;
  delivery_window: string;
  shipping_method: string;
  status: OrderStatus;
  special_instructions?: string;
  created_by: string;
}

// Mock Products Database - MediSupply Medical Products
export const PRODUCTS: Product[] = [
  {
    id: "MED-001",
    name: "Insulina Glargina 100UI/ml",
    category: "Medicamentos",
    description: "Insulina de acción prolongada para diabetes tipo 1 y 2",
    price: 145.5,
    stock_quantity: 850,
    reserved_quantity: 120,
    lead_time_days: 2,
    warehouse_location: "Bogotá",
    sku: "INS-GLAR-100",
    requires_cold_chain: true,
    temperature_range: "2-8°C",
    expiration_date: "2025-08-15",
    lot_number: "LOT-2024-INS-0847",
    regulatory_approval: ["INVIMA", "DIGEMID", "ARCSA", "COFEPRIS"],
    min_order_quantity: 10,
  },
  {
    id: "MED-002",
    name: "Paracetamol 500mg (Caja x 100)",
    category: "Medicamentos",
    description: "Analgésico y antipirético de uso común",
    price: 12.75,
    stock_quantity: 5200,
    reserved_quantity: 450,
    lead_time_days: 1,
    warehouse_location: "Medellín",
    sku: "PARA-500-100",
    requires_cold_chain: false,
    expiration_date: "2026-12-31",
    lot_number: "LOT-2024-PAR-1523",
    regulatory_approval: ["INVIMA", "DIGEMID", "ARCSA", "COFEPRIS"],
    min_order_quantity: 50,
  },
  {
    id: "BIO-001",
    name: "Monitor de Signos Vitales Multiparamétrico",
    category: "Equipo Biomédico",
    description:
      "Monitor de ECG, SpO2, NIBP, temperatura y frecuencia respiratoria",
    price: 3250.0,
    stock_quantity: 15,
    reserved_quantity: 3,
    lead_time_days: 7,
    warehouse_location: "Lima",
    sku: "MON-VITAL-MP5",
    requires_cold_chain: false,
    regulatory_approval: ["INVIMA", "DIGEMID", "FDA"],
    min_order_quantity: 1,
  },
  {
    id: "BIO-002",
    name: "Ventilador Mecánico Portátil",
    category: "Equipo Biomédico",
    description:
      "Ventilador para cuidados intensivos con modos invasivos y no invasivos",
    price: 8500.0,
    stock_quantity: 8,
    reserved_quantity: 2,
    lead_time_days: 10,
    warehouse_location: "Ciudad de México",
    sku: "VENT-PORT-V3",
    requires_cold_chain: false,
    regulatory_approval: ["COFEPRIS", "FDA", "CE"],
    min_order_quantity: 1,
  },
  {
    id: "INS-001",
    name: "Guantes de Nitrilo sin Polvo (Caja x 100)",
    category: "Insumos Médicos",
    description: "Guantes desechables de nitrilo, talla M",
    price: 18.5,
    stock_quantity: 3800,
    reserved_quantity: 420,
    lead_time_days: 1,
    warehouse_location: "Bogotá",
    sku: "GUAN-NIT-M-100",
    requires_cold_chain: false,
    expiration_date: "2027-06-30",
    lot_number: "LOT-2024-GNT-0932",
    regulatory_approval: ["INVIMA", "FDA"],
    min_order_quantity: 20,
  },
  {
    id: "INS-002",
    name: "Jeringas Desechables 10ml (Caja x 100)",
    category: "Insumos Médicos",
    description: "Jeringas estériles con aguja 21G",
    price: 22.0,
    stock_quantity: 4500,
    reserved_quantity: 380,
    lead_time_days: 1,
    warehouse_location: "Medellín",
    sku: "JER-10ML-21G",
    requires_cold_chain: false,
    expiration_date: "2028-03-31",
    lot_number: "LOT-2024-JER-1245",
    regulatory_approval: ["INVIMA", "DIGEMID", "ARCSA"],
    min_order_quantity: 30,
  },
  {
    id: "LAB-001",
    name: "Reactivo PCR COVID-19 (Kit x 96 pruebas)",
    category: "Reactivos de Laboratorio",
    description: "Kit de detección molecular de SARS-CoV-2 por RT-PCR",
    price: 485.0,
    stock_quantity: 120,
    reserved_quantity: 25,
    lead_time_days: 3,
    warehouse_location: "Lima",
    sku: "PCR-COV-96",
    requires_cold_chain: true,
    temperature_range: "-20°C",
    expiration_date: "2025-09-30",
    lot_number: "LOT-2024-PCR-0654",
    regulatory_approval: ["INVIMA", "DIGEMID", "FDA", "EUA"],
    min_order_quantity: 5,
  },
  {
    id: "LAB-002",
    name: "Tubos de Ensayo Vacutainer (Caja x 100)",
    category: "Reactivos de Laboratorio",
    description: "Tubos con anticoagulante EDTA para hematología",
    price: 35.0,
    stock_quantity: 2200,
    reserved_quantity: 180,
    lead_time_days: 2,
    warehouse_location: "Quito",
    sku: "TUB-EDTA-100",
    requires_cold_chain: false,
    expiration_date: "2026-11-30",
    lot_number: "LOT-2024-TUB-0876",
    regulatory_approval: ["ARCSA", "INVIMA", "DIGEMID"],
    min_order_quantity: 10,
  },
  {
    id: "COLD-001",
    name: "Vacuna Influenza Tetravalente",
    category: "Cadena de Frío",
    description: "Vacuna contra influenza, presentación x 10 dosis",
    price: 95.0,
    stock_quantity: 0,
    reserved_quantity: 0,
    lead_time_days: 14,
    warehouse_location: "Bogotá",
    sku: "VAC-INFLU-TETRA",
    requires_cold_chain: true,
    temperature_range: "2-8°C",
    expiration_date: "2025-06-30",
    lot_number: "LOT-2024-VAC-0423",
    regulatory_approval: ["INVIMA", "DIGEMID", "ARCSA", "COFEPRIS", "OMS"],
    min_order_quantity: 20,
  },
  {
    id: "BIO-003",
    name: "Desfibrilador Externo Automático (DEA)",
    category: "Equipo Biomédico",
    description: "DEA con indicaciones de voz en español y pantalla LCD",
    price: 1850.0,
    stock_quantity: 28,
    reserved_quantity: 5,
    lead_time_days: 5,
    warehouse_location: "Ciudad de México",
    sku: "DEA-AUTO-ES",
    requires_cold_chain: false,
    regulatory_approval: ["COFEPRIS", "FDA", "CE", "INVIMA"],
    min_order_quantity: 1,
  },
];

// Mock Customers Database - MediSupply Institutional Clients
export const CUSTOMERS: Customer[] = [
  {
    id: "HOSP-001",
    name: "Hospital Universitario San Ignacio",
    customer_type: "Hospital",
    email: "compras@hospitalsanignacio.edu.co",
    phone: "+57-1-594-6161",
    shipping_address: {
      street: "Carrera 7 No. 40-62",
      city: "Bogotá",
      state: "Cundinamarca",
      zip: "110231",
      country: "Colombia",
    },
    billing_address: {
      street: "Carrera 7 No. 40-62",
      city: "Bogotá",
      state: "Cundinamarca",
      zip: "110231",
      country: "Colombia",
    },
    payment_terms: "Net 30",
    discount_tier: "Estratégico",
    order_history: ["ORD-2024-001", "ORD-2024-015", "ORD-2024-028"],
    credit_limit: 250000,
    notes:
      "Cliente prioritario. Hospital de alta complejidad. Requiere cadena de frío",
    license_number: "REPS-CO-2304567",
    has_cold_storage: true,
    priority_customer: true,
    average_monthly_orders: 18,
  },
  {
    id: "HOSP-002",
    name: "Hospital Nacional Edgardo Rebagliati Martins",
    customer_type: "Hospital",
    email: "logistica@rebagliati.gob.pe",
    phone: "+51-1-265-4901",
    shipping_address: {
      street: "Av. Edgardo Rebagliati 490",
      city: "Lima",
      state: "Lima",
      zip: "15072",
      country: "Perú",
    },
    billing_address: {
      street: "Av. Edgardo Rebagliati 490",
      city: "Lima",
      state: "Lima",
      zip: "15072",
      country: "Perú",
    },
    payment_terms: "Net 60",
    discount_tier: "Corporativo",
    order_history: [
      "ORD-2024-003",
      "ORD-2024-012",
      "ORD-2024-019",
      "ORD-2024-031",
    ],
    credit_limit: 180000,
    notes:
      "Hospital de EsSalud. Requiere facturación detallada con códigos SUNAT",
    license_number: "REPS-PE-0804523",
    has_cold_storage: true,
    priority_customer: true,
    average_monthly_orders: 14,
  },
  {
    id: "LAB-001",
    name: "Laboratorio Clínico RefLab",
    customer_type: "Laboratorio",
    email: "compras@reflab.com.co",
    phone: "+57-4-448-2323",
    shipping_address: {
      street: "Calle 53 No. 45-95",
      city: "Medellín",
      state: "Antioquia",
      zip: "050012",
      country: "Colombia",
    },
    billing_address: {
      street: "Calle 53 No. 45-95",
      city: "Medellín",
      state: "Antioquia",
      zip: "050012",
      country: "Colombia",
    },
    payment_terms: "Net 30",
    discount_tier: "Preferencial",
    order_history: ["ORD-2024-007", "ORD-2024-021"],
    credit_limit: 65000,
    notes: "Laboratorio de referencia. Alta rotación de reactivos",
    license_number: "REPS-CO-1205698",
    has_cold_storage: true,
    priority_customer: false,
    average_monthly_orders: 8,
  },
  {
    id: "CLIN-001",
    name: "Clínica Santa María",
    customer_type: "Clínica",
    email: "abastecimiento@clinicasantamaria.ec",
    phone: "+593-2-398-5000",
    shipping_address: {
      street: "Av. Occidental N29-39",
      city: "Quito",
      state: "Pichincha",
      zip: "170150",
      country: "Ecuador",
    },
    billing_address: {
      street: "Av. Occidental N29-39",
      city: "Quito",
      state: "Pichincha",
      zip: "170150",
      country: "Ecuador",
    },
    payment_terms: "Contado",
    discount_tier: "Básico",
    order_history: [],
    credit_limit: 35000,
    notes: "Cliente nuevo. Clínica de mediana complejidad",
    license_number: "REPS-EC-0306741",
    has_cold_storage: false,
    priority_customer: false,
    average_monthly_orders: 0,
  },
  {
    id: "INST-001",
    name: "Instituto Nacional de Salud Pública",
    customer_type: "Instituto de Salud",
    email: "adquisiciones@insp.mx",
    phone: "+52-55-5487-1000",
    shipping_address: {
      street: "Av. Universidad 655",
      city: "Ciudad de México",
      state: "Coyoacán",
      zip: "04510",
      country: "México",
    },
    billing_address: {
      street: "Av. Universidad 655",
      city: "Ciudad de México",
      state: "Coyoacán",
      zip: "04510",
      country: "México",
    },
    payment_terms: "Net 90",
    discount_tier: "Corporativo",
    order_history: [
      "ORD-2024-005",
      "ORD-2024-018",
      "ORD-2024-025",
      "ORD-2024-033",
    ],
    credit_limit: 320000,
    notes: "Institución gubernamental. Requiere licitaciones y contratos marco",
    license_number: "REPS-MX-0509832",
    has_cold_storage: true,
    priority_customer: true,
    average_monthly_orders: 22,
  },
  {
    id: "LAB-002",
    name: "Centro de Diagnóstico Médico LabMax",
    customer_type: "Centro Diagnóstico",
    email: "compras@labmax.pe",
    phone: "+51-1-628-4500",
    shipping_address: {
      street: "Av. Javier Prado Este 4200",
      city: "Lima",
      state: "Lima",
      zip: "15023",
      country: "Perú",
    },
    billing_address: {
      street: "Av. Javier Prado Este 4200",
      city: "Lima",
      state: "Lima",
      zip: "15023",
      country: "Perú",
    },
    payment_terms: "Net 30",
    discount_tier: "Preferencial",
    order_history: ["ORD-2024-009", "ORD-2024-024"],
    credit_limit: 45000,
    notes:
      "Centro de diagnóstico con múltiples sedes. Especializado en imagenología",
    license_number: "REPS-PE-0607854",
    has_cold_storage: true,
    priority_customer: false,
    average_monthly_orders: 6,
  },
];

// Mock Orders Database - MediSupply Orders
export const ORDERS: Order[] = [
  {
    order_id: "ORD-2024-001",
    customer_id: "HOSP-001",
    customer_name: "Hospital Universitario San Ignacio",
    order_date: "2024-01-15",
    items: [
      {
        product_id: "MED-001",
        product_name: "Insulina Glargina 100UI/ml",
        quantity: 150,
        unit_price: 145.5,
        discount_percent: 15,
        line_total: 18551.25,
      },
      {
        product_id: "INS-001",
        product_name: "Guantes de Nitrilo sin Polvo (Caja x 100)",
        quantity: 200,
        unit_price: 18.5,
        discount_percent: 15,
        line_total: 3145.0,
      },
    ],
    subtotal: 25525.0,
    discount_amount: 3828.75,
    tax_amount: 1952.66,
    shipping_cost: 0,
    total: 23648.91,
    payment_terms: "Net 30",
    shipping_address: {
      street: "Carrera 7 No. 40-62",
      city: "Bogotá",
      state: "Cundinamarca",
      zip: "110231",
      country: "Colombia",
    },
    estimated_delivery_date: "2024-01-18",
    delivery_window: "2-3 días hábiles",
    shipping_method: "Cadena de Frío Express",
    status: "entregado",
    special_instructions:
      "Mantener cadena de frío estricta. Entrega en área de farmacia.",
    created_by: "Agente Comercial",
  },
];

// Discount tier percentages for MediSupply customers
export const DISCOUNT_TIERS: Record<DiscountTier, number> = {
  Básico: 0,
  Preferencial: 5,
  Corporativo: 10,
  Estratégico: 15,
};

// Shipping costs by distance and type (USD)
export const SHIPPING_RATES = {
  local: 0, // Same city as warehouse
  regional: 45, // Same country
  international: 120, // Cross-border within Latin America
  cold_chain: 85, // Additional cost for cold chain
  express: 150, // Rush shipping (<24h)
};

// Tax rate (simplified - varies by country: CO 19%, PE 18%, EC 12%, MX 16%)
// Using average of 16% for calculations
export const TAX_RATE = 0.16;

// Helper function to get product by ID or name
export function findProduct(identifier: string): Product | undefined {
  return PRODUCTS.find(
    (p) =>
      p.id.toLowerCase() === identifier.toLowerCase() ||
      p.name.toLowerCase().includes(identifier.toLowerCase()) ||
      p.sku.toLowerCase() === identifier.toLowerCase()
  );
}

// Helper function to get customer by ID, name, or email
export function findCustomer(identifier: string): Customer | undefined {
  return CUSTOMERS.find(
    (c) =>
      c.id.toLowerCase() === identifier.toLowerCase() ||
      c.name.toLowerCase().includes(identifier.toLowerCase()) ||
      c.email.toLowerCase() === identifier.toLowerCase()
  );
}

// Helper function to calculate available stock
export function getAvailableStock(product: Product): number {
  return product.stock_quantity - product.reserved_quantity;
}

// Helper function to generate order ID
export function generateOrderId(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `ORD-2024-${timestamp}-${random}`;
}
