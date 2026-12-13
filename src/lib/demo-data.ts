import type { ActivityLog, Business, Note, Order } from "@/types/crm";

export interface DemoDataset {
  businesses: Business[];
  orders: Order[];
  notes: Note[];
  activityLogs: ActivityLog[];
}

function isoDaysOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function dateDaysOffset(days: number): string {
  return isoDaysOffset(days).slice(0, 10);
}

export function createDemoDataset(actorId: string | null = null): DemoDataset {
  const ids = {
    paris: "10000000-0000-4000-8000-000000000001",
    london: "10000000-0000-4000-8000-000000000002",
    newYork: "10000000-0000-4000-8000-000000000003",
    tokyo: "10000000-0000-4000-8000-000000000004",
    dubai: "10000000-0000-4000-8000-000000000005",
    singapore: "10000000-0000-4000-8000-000000000006",
  };

  const created = isoDaysOffset(-14);

  const businesses: Business[] = [
    {
      id: ids.paris,
      name: "[DEMO] Lumina Cloud Systems",
      latitude: 48.8919,
      longitude: 2.2389,
      address: "1 Place de la Défense",
      city: "Paris",
      country: "France",
      phone: "+33 1 40 90 00 10",
      contact_person: "Claire Moreau",
      category: "Technology",
      description:
        "[DEMO] European cloud infrastructure and enterprise telemetry hub in La Défense.",
      is_demo: true,
      created_by: actorId,
      created_at: created,
      updated_at: created,
    },
    {
      id: ids.london,
      name: "[DEMO] Meridian Capital Group",
      latitude: 51.5054,
      longitude: -0.0235,
      address: "1 Canada Square, Canary Wharf",
      city: "London",
      country: "United Kingdom",
      phone: "+44 20 7946 0821",
      contact_person: "Arthur Pendelton",
      category: "Finance",
      description:
        "[DEMO] Institutional treasury and cross-border commercial settlement desk.",
      is_demo: true,
      created_by: actorId,
      created_at: created,
      updated_at: created,
    },
    {
      id: ids.newYork,
      name: "[DEMO] Hudson Apex Logistics",
      latitude: 40.7527,
      longitude: -73.9772,
      address: "89 E 42nd Street, Midtown",
      city: "New York",
      country: "United States",
      phone: "+1 212 555 0148",
      contact_person: "Elena Vance",
      category: "Logistics",
      description:
        "[DEMO] North American freight routing and cold-chain distribution hub.",
      is_demo: true,
      created_by: actorId,
      created_at: created,
      updated_at: created,
    },
    {
      id: ids.tokyo,
      name: "[DEMO] Shibuya Robotics Lab",
      latitude: 35.658,
      longitude: 139.7016,
      address: "2-24-12 Shibuya, Shibuya-ku",
      city: "Tokyo",
      country: "Japan",
      phone: "+81 3 5555 0192",
      contact_person: "Kenji Takahashi",
      category: "Manufacturing",
      description:
        "[DEMO] Automated assembly sensors and precision robotics partner.",
      is_demo: true,
      created_by: actorId,
      created_at: created,
      updated_at: created,
    },
    {
      id: ids.dubai,
      name: "[DEMO] Crescent Gulf Trade",
      latitude: 25.2116,
      longitude: 55.2806,
      address: "Gate Village 4, DIFC",
      city: "Dubai",
      country: "United Arab Emirates",
      phone: "+971 4 555 0173",
      contact_person: "Tariq Al-Mansoor",
      category: "Real Estate",
      description:
        "[DEMO] Commercial tower portfolio and regional retail leasing partner.",
      is_demo: true,
      created_by: actorId,
      created_at: created,
      updated_at: created,
    },
    {
      id: ids.singapore,
      name: "[DEMO] Marina Bay BioHealth",
      latitude: 1.2834,
      longitude: 103.8607,
      address: "10 Bayfront Avenue",
      city: "Singapore",
      country: "Singapore",
      phone: "+65 6555 0134",
      contact_person: "Mei Lin Tan",
      category: "Healthcare",
      description:
        "[DEMO] APAC diagnostic equipment distribution and clinical supply center.",
      is_demo: true,
      created_by: actorId,
      created_at: created,
      updated_at: created,
    },
  ];

  const orders: Order[] = [
    {
      id: "20000000-0000-4000-8000-000000000001",
      business_id: ids.paris,
      title: "[DEMO] Edge Rack Deployment Q4",
      product_name: "NovaBlade 4U Telemetry Node",
      quantity: 12,
      price: 48500,
      order_date: dateDaysOffset(-6),
      delivery_date: dateDaysOffset(4),
      description: "[DEMO] High-density edge compute cluster installation.",
      priority: "High",
      status: "In Progress",
      created_by: actorId,
      created_at: isoDaysOffset(-6),
      updated_at: isoDaysOffset(-2),
    },
    {
      id: "20000000-0000-4000-8000-000000000002",
      business_id: ids.london,
      title: "[DEMO] Hardware Security Modules",
      product_name: "VaultKey HSM-900",
      quantity: 6,
      price: 31200,
      order_date: dateDaysOffset(-12),
      delivery_date: dateDaysOffset(-2),
      description: "[DEMO] FIPS 140-3 key management appliances delivered.",
      priority: "Medium",
      status: "Completed",
      created_by: actorId,
      created_at: isoDaysOffset(-12),
      updated_at: isoDaysOffset(-2),
    },
    {
      id: "20000000-0000-4000-8000-000000000003",
      business_id: ids.newYork,
      title: "[DEMO] Cold-Chain GPS Trackers",
      product_name: "CryoPulse IoT Beacon",
      quantity: 150,
      price: 18900,
      order_date: dateDaysOffset(-3),
      delivery_date: dateDaysOffset(8),
      description: "[DEMO] Satellite-linked temperature telemetry beacons.",
      priority: "Medium",
      status: "Pending",
      created_by: actorId,
      created_at: isoDaysOffset(-3),
      updated_at: isoDaysOffset(-3),
    },
    {
      id: "20000000-0000-4000-8000-000000000004",
      business_id: ids.tokyo,
      title: "[DEMO] LiDAR Sensor Batch",
      product_name: "OptiScan 360 Array",
      quantity: 40,
      price: 64000,
      order_date: dateDaysOffset(-2),
      delivery_date: dateDaysOffset(2),
      description: "[DEMO] Rush calibration batch for Shibuya robotics line.",
      priority: "Urgent",
      status: "Pending",
      created_by: actorId,
      created_at: isoDaysOffset(-2),
      updated_at: isoDaysOffset(-1),
    },
    {
      id: "20000000-0000-4000-8000-000000000005",
      business_id: ids.dubai,
      title: "[DEMO] Smart Building Controllers",
      product_name: "AeroGrid HVAC Hub",
      quantity: 24,
      price: 27400,
      order_date: dateDaysOffset(-10),
      delivery_date: dateDaysOffset(12),
      description: "[DEMO] Tower energy automation panels for DIFC Gate Village.",
      priority: "Low",
      status: "In Progress",
      created_by: actorId,
      created_at: isoDaysOffset(-10),
      updated_at: isoDaysOffset(-4),
    },
    {
      id: "20000000-0000-4000-8000-000000000006",
      business_id: ids.singapore,
      title: "[DEMO] Diagnostic Analyzer Units",
      product_name: "BioCore Pro S2",
      quantity: 8,
      price: 92000,
      order_date: dateDaysOffset(-18),
      delivery_date: dateDaysOffset(-5),
      description: "[DEMO] Clinical lab analyzers installed and verified.",
      priority: "High",
      status: "Completed",
      created_by: actorId,
      created_at: isoDaysOffset(-18),
      updated_at: isoDaysOffset(-5),
    },
  ];

  const notes: Note[] = [
    {
      id: "30000000-0000-4000-8000-000000000001",
      business_id: ids.tokyo,
      title: "[DEMO] Confirm customs clearance for LiDAR shipment",
      description:
        "[DEMO] Coordinate with Kenji Takahashi on Narita express broker paperwork before Tuesday.",
      priority: "High",
      status: "Open",
      created_by: actorId,
      created_at: isoDaysOffset(-1),
      updated_at: isoDaysOffset(-1),
    },
    {
      id: "30000000-0000-4000-8000-000000000002",
      business_id: ids.paris,
      title: "[DEMO] Schedule La Défense site rack inspection",
      description:
        "[DEMO] Verify 3-phase power redundancy and fiber cross-connect with Claire Moreau.",
      priority: "High",
      status: "Open",
      created_by: actorId,
      created_at: isoDaysOffset(-2),
      updated_at: isoDaysOffset(-2),
    },
    {
      id: "30000000-0000-4000-8000-000000000003",
      business_id: ids.newYork,
      title: "[DEMO] Review cold-chain SLA addendum",
      description:
        "[DEMO] Legal approved updated telemetry retention terms for 2027.",
      priority: "Medium",
      status: "Open",
      created_by: actorId,
      created_at: isoDaysOffset(-3),
      updated_at: isoDaysOffset(-3),
    },
    {
      id: "30000000-0000-4000-8000-000000000004",
      business_id: ids.london,
      title: "[DEMO] Sign-off received on HSM installation",
      description:
        "[DEMO] Arthur Pendelton confirmed acceptance testing passed.",
      priority: "Low",
      status: "Completed",
      created_by: actorId,
      created_at: isoDaysOffset(-5),
      updated_at: isoDaysOffset(-2),
    },
  ];

  const activityLogs: ActivityLog[] = [
    {
      id: "40000000-0000-4000-8000-000000000001",
      business_id: ids.tokyo,
      actor_id: actorId,
      entity_type: "order",
      entity_id: orders[3].id,
      action: "created",
      summary: "[DEMO] Created urgent order '[DEMO] LiDAR Sensor Batch' for Shibuya Robotics Lab",
      metadata: { is_demo: true },
      created_at: isoDaysOffset(-1),
    },
    {
      id: "40000000-0000-4000-8000-000000000002",
      business_id: ids.paris,
      actor_id: actorId,
      entity_type: "note",
      entity_id: notes[1].id,
      action: "created",
      summary: "[DEMO] Added high-priority note for Lumina Cloud Systems",
      metadata: { is_demo: true },
      created_at: isoDaysOffset(-2),
    },
    {
      id: "40000000-0000-4000-8000-000000000003",
      business_id: ids.london,
      actor_id: actorId,
      entity_type: "order",
      entity_id: orders[1].id,
      action: "status_changed",
      summary: "[DEMO] Marked order '[DEMO] Hardware Security Modules' as Completed",
      metadata: { is_demo: true },
      created_at: isoDaysOffset(-2),
    },
  ];

  return { businesses, orders, notes, activityLogs };
}
