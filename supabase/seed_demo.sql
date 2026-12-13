-- Globe Business Manager 3D — Optional DEMO Dataset
-- Clearly labeled DEMO records using real commercial district coordinates.
-- Run manually ONLY if you want sample data in your Supabase instance.

WITH inserted_businesses AS (
  INSERT INTO public.businesses (
    name, latitude, longitude, address, city, country,
    phone, contact_person, category, description, is_demo
  )
  VALUES
    (
      '[DEMO] Lumina Cloud Systems',
      48.8919, 2.2389,
      '1 Place de la Défense', 'Paris', 'France',
      '+33 1 40 90 00 10', 'Claire Moreau', 'Technology',
      '[DEMO] European cloud infrastructure and enterprise telemetry hub in La Défense.',
      true
    ),
    (
      '[DEMO] Meridian Capital Group',
      51.5054, -0.0235,
      '1 Canada Square, Canary Wharf', 'London', 'United Kingdom',
      '+44 20 7946 0821', 'Arthur Pendelton', 'Finance',
      '[DEMO] Institutional treasury and cross-border commercial settlement desk.',
      true
    ),
    (
      '[DEMO] Hudson Apex Logistics',
      40.7527, -73.9772,
      '89 E 42nd Street, Midtown', 'New York', 'United States',
      '+1 212 555 0148', 'Elena Vance', 'Logistics',
      '[DEMO] North American freight routing and cold-chain distribution hub.',
      true
    ),
    (
      '[DEMO] Shibuya Robotics Lab',
      35.6580, 139.7016,
      '2-24-12 Shibuya, Shibuya-ku', 'Tokyo', 'Japan',
      '+81 3 5555 0192', 'Kenji Takahashi', 'Manufacturing',
      '[DEMO] Automated assembly sensors and precision robotics partner.',
      true
    ),
    (
      '[DEMO] Crescent Gulf Trade',
      25.2116, 55.2806,
      'Gate Village 4, DIFC', 'Dubai', 'United Arab Emirates',
      '+971 4 555 0173', 'Tariq Al-Mansoor', 'Real Estate',
      '[DEMO] Commercial tower portfolio and regional retail leasing partner.',
      true
    ),
    (
      '[DEMO] Marina Bay BioHealth',
      1.2834, 103.8607,
      '10 Bayfront Avenue', 'Singapore', 'Singapore',
      '+65 6555 0134', 'Mei Lin Tan', 'Healthcare',
      '[DEMO] APAC diagnostic equipment distribution and clinical supply center.',
      true
    )
  RETURNING id, name
)
INSERT INTO public.orders (
  business_id, title, product_name, quantity, price,
  order_date, delivery_date, description, priority, status
)
SELECT
  b.id,
  CASE b.name
    WHEN '[DEMO] Lumina Cloud Systems' THEN '[DEMO] Edge Rack Deployment Q4'
    WHEN '[DEMO] Meridian Capital Group' THEN '[DEMO] Hardware Security Modules'
    WHEN '[DEMO] Hudson Apex Logistics' THEN '[DEMO] Cold-Chain GPS Trackers'
    WHEN '[DEMO] Shibuya Robotics Lab' THEN '[DEMO] LiDAR Sensor Batch'
    WHEN '[DEMO] Crescent Gulf Trade' THEN '[DEMO] Smart Building Controllers'
    ELSE '[DEMO] Diagnostic Analyzer Units'
  END,
  CASE b.name
    WHEN '[DEMO] Lumina Cloud Systems' THEN 'NovaBlade 4U Telemetry Node'
    WHEN '[DEMO] Meridian Capital Group' THEN 'VaultKey HSM-900'
    WHEN '[DEMO] Hudson Apex Logistics' THEN 'CryoPulse IoT Beacon'
    WHEN '[DEMO] Shibuya Robotics Lab' THEN 'OptiScan 360 Array'
    WHEN '[DEMO] Crescent Gulf Trade' THEN 'AeroGrid HVAC Hub'
    ELSE 'BioCore Pro S2'
  END,
  CASE b.name
    WHEN '[DEMO] Lumina Cloud Systems' THEN 12
    WHEN '[DEMO] Meridian Capital Group' THEN 6
    WHEN '[DEMO] Hudson Apex Logistics' THEN 150
    WHEN '[DEMO] Shibuya Robotics Lab' THEN 40
    WHEN '[DEMO] Crescent Gulf Trade' THEN 24
    ELSE 8
  END,
  CASE b.name
    WHEN '[DEMO] Lumina Cloud Systems' THEN 48500.00
    WHEN '[DEMO] Meridian Capital Group' THEN 31200.00
    WHEN '[DEMO] Hudson Apex Logistics' THEN 18900.00
    WHEN '[DEMO] Shibuya Robotics Lab' THEN 64000.00
    WHEN '[DEMO] Crescent Gulf Trade' THEN 27400.00
    ELSE 92000.00
  END,
  CURRENT_DATE - INTERVAL '5 days',
  CURRENT_DATE + INTERVAL '9 days',
  '[DEMO] Sample commercial fulfillment order for testing CRM workflows.',
  CASE b.name
    WHEN '[DEMO] Shibuya Robotics Lab' THEN 'Urgent'
    WHEN '[DEMO] Lumina Cloud Systems' THEN 'High'
    ELSE 'Medium'
  END,
  CASE b.name
    WHEN '[DEMO] Meridian Capital Group' THEN 'Completed'
    WHEN '[DEMO] Lumina Cloud Systems' THEN 'In Progress'
    ELSE 'Pending'
  END
FROM inserted_businesses b;

INSERT INTO public.notes (business_id, title, description, priority, status)
SELECT
  id,
  '[DEMO] Quarterly Executive Check-in',
  '[DEMO] Confirm delivery schedule, SLA compliance, and renewal terms with site contact.',
  CASE WHEN name LIKE '%Shibuya%' OR name LIKE '%Lumina%' THEN 'High' ELSE 'Medium' END,
  'Open'
FROM public.businesses
WHERE is_demo = true;

INSERT INTO public.activity_logs (business_id, entity_type, action, summary, metadata)
SELECT
  id,
  'business',
  'seeded_demo',
  '[DEMO] Seeded sample business ' || name,
  jsonb_build_object('is_demo', true)
FROM public.businesses
WHERE is_demo = true;
