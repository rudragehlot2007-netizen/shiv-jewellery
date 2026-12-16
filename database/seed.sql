-- ============================================================================
-- SHIV JEWELRY — Demo Seed Data
-- Run after database/schema.sql to populate initial categories, products,
-- variants, coupons, and verified customer reviews.
-- ============================================================================

INSERT INTO public.categories (id, name, slug, description, image_url, display_order, is_featured)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'Necklaces', 'necklaces', 'Signature diamond, polki, and 22K gold collars crafted for timeless poise.', '/images/gallery-1.jpg', 1, TRUE),
  ('11111111-1111-1111-1111-111111111102', 'Bridal Jewelry', 'bridal-jewelry', 'Heirloom bridal suites hand-set with uncut jadau, polki, and VVS diamonds.', '/images/gallery-3.jpg', 2, TRUE),
  ('11111111-1111-1111-1111-111111111103', 'Earrings', 'earrings', 'Royal chandbalis, jhumkas, and diamond drops with architectural balance.', '/images/earrings-chandbali.jpg', 3, TRUE),
  ('11111111-1111-1111-1111-111111111104', 'Rings', 'rings', 'IGI-certified solitaires and sculptural gold bands.', '/images/ring-solitaire.jpg', 4, TRUE),
  ('11111111-1111-1111-1111-111111111105', 'Bangles & Bracelets', 'bangles', 'Hand-engraved 22K kadas, kundan cuffs, and diamond tennis bracelets.', '/images/bangle-kundan.jpg', 5, TRUE),
  ('11111111-1111-1111-1111-111111111106', 'Pendants', 'pendants', 'Delicate botanical motifs and solitaire pendants for luminous everyday wear.', '/images/pendant-lotus.jpg', 6, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  id, category_id, name, slug, sku, short_description, description,
  price_inr, discount_price_inr, metal_type, purity, weight_grams, gemstones,
  collection_tag, stock_quantity, is_featured, is_new_arrival, is_best_seller, is_bridal, rating_avg, review_count
)
VALUES
  (
    '22222222-2222-2222-2222-222222222201',
    '11111111-1111-1111-1111-111111111102',
    'Rajwada Polki & Diamond Bridal Haar',
    'rajwada-polki-diamond-bridal-haar',
    'SJ-BRD-001',
    'Hand-crafted 22K gold bridal collar encrusted with rose-cut polki and pear-drop solitaire.',
    'A museum-worthy bridal centerpiece from the SHIV JEWELRY Atelier. Over 420 hours of master karigar hand-setting unite 22K BIS hallmarked gold filigree with ethically sourced VVS-EF diamonds.',
    685000, 635000, '22K Hallmarked Yellow Gold', 'BIS 916 & IGI Certified', 118.4, 'Uncut Polki & 14.2 ct VVS-EF Diamonds',
    'Bridal', 2, TRUE, FALSE, TRUE, TRUE, 5.0, 14
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    '11111111-1111-1111-1111-111111111101',
    'Pushpa Marquise Floral Diamond Necklace',
    'pushpa-marquise-floral-diamond-necklace',
    'SJ-FLR-002',
    'Articulated marquise-leaf diamond vine with a luminous 3.4 ct pear-drop pendant.',
    'Inspired by midnight-blooming jasmine, each marquise petal is individually hinged in 18K champagne gold so the necklace drapes effortlessly along the collarbone.',
    445000, NULL, '18K Champagne Gold', 'BIS 750 & IGI VVS-EF', 46.2, '9.8 ct Marquise & Pear Diamonds',
    'Floral', 4, TRUE, TRUE, TRUE, FALSE, 4.9, 19
  ),
  (
    '22222222-2222-2222-2222-222222222203',
    '11111111-1111-1111-1111-111111111101',
    'Neelam Sapphire & Gold Leaf Collar',
    'neelam-sapphire-gold-leaf-collar',
    'SJ-NCK-003',
    'Sculpted 22K gold botanical branches cradling a Ceylon blue sapphire and twin diamond drops.',
    'A modern heirloom blending temple-inspired goldsmithing with contemporary silhouette.',
    390000, 355000, '22K Hallmarked Gold', 'BIS 916', 54.0, '4.1 ct Ceylon Sapphire & VVS Diamonds',
    'Heritage', 3, TRUE, TRUE, FALSE, FALSE, 4.9, 8
  ),
  (
    '22222222-2222-2222-2222-222222222204',
    '11111111-1111-1111-1111-111111111101',
    'Surya Graduated Solitaire Rivière',
    'surya-graduated-solitaire-riviere',
    'SJ-NCK-004',
    'Seamless graduated round-brilliant diamond rivière anchored by a 4.0 ct pear drop.',
    'Precision-calibrated diamonds graduate softly toward the center, catching every candlelit reflection.',
    520000, NULL, '18K Yellow Gold', 'BIS 750 & GIA', 38.5, '12.5 ct VVS-EF Diamonds',
    'Modern', 3, FALSE, TRUE, TRUE, TRUE, 5.0, 11
  ),
  (
    '22222222-2222-2222-2222-222222222205',
    '11111111-1111-1111-1111-111111111103',
    'Noor Polki & Gold Chandbali Earrings',
    'noor-polki-gold-chandbali-earrings',
    'SJ-EAR-005',
    'Crescent-moon 22K gold chandbalis set with uncut polki and pearl-drop filigree.',
    'Balanced for effortless all-evening comfort with hand-granulated gold beads and luminous polki slices.',
    165000, 149000, '22K Hallmarked Gold', 'BIS 916', 28.4, 'Uncut Polki & Basra-style Pearls',
    'Traditional', 6, TRUE, FALSE, TRUE, TRUE, 4.8, 23
  ),
  (
    '22222222-2222-2222-2222-222222222206',
    '11111111-1111-1111-1111-111111111104',
    'Kaveri Emerald-Cut Solitaire Ring',
    'kaveri-emerald-cut-solitaire-ring',
    'SJ-RNG-006',
    'Architectural 2.2 ct emerald-cut diamond set in 18K gold with micro-pavé gallery.',
    'Clean step-cut facets meet a sculpted cathedral setting. Hand-finished with an IGI-certified center stone.',
    245000, NULL, '18K Yellow Gold', 'BIS 750 & IGI VVS1', 6.8, '2.2 ct Emerald-Cut & Pavé Diamonds',
    'Modern', 5, TRUE, TRUE, FALSE, FALSE, 4.9, 16
  ),
  (
    '22222222-2222-2222-2222-222222222207',
    '11111111-1111-1111-1111-111111111105',
    'Maharani Kundan Heritage Kada Pair',
    'maharani-kundan-heritage-kada-pair',
    'SJ-BNG-007',
    'Twin 22K gold hinged kadas adorned with hand-foiled kundan and meenakari reverse.',
    'Each kada opens smoothly on a concealed screw-pin hinge and reveals hand-painted Jaipur meenakari enamel.',
    285000, 264000, '22K Hallmarked Gold', 'BIS 916', 64.0, 'Bikaneri Kundan & Diamonds',
    'Heritage', 4, FALSE, FALSE, TRUE, TRUE, 4.9, 12
  ),
  (
    '22222222-2222-2222-2222-222222222208',
    '11111111-1111-1111-1111-111111111106',
    'Padma Diamond Lotus Pendant',
    'padma-diamond-lotus-pendant',
    'SJ-PND-008',
    'Sculpted 18K gold sacred lotus petal pendant suspended from a diamond-cut cable chain.',
    'Micro-pavé diamonds trace each lotus petal, catching light with subtle movement against the collarbone.',
    88000, 79500, '18K Yellow Gold', 'BIS 750 & IGI', 9.4, '0.85 ct VVS-EF Diamonds',
    'Modern', 9, FALSE, TRUE, TRUE, FALSE, 4.8, 31
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.product_images (id, product_id, image_url, alt_text, display_order, is_primary)
VALUES
  ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', '/images/gallery-3.jpg', 'Rajwada Polki & Diamond Bridal Haar', 1, TRUE),
  ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', '/animations/bridal/001.webp', 'Rajwada Bridal Collar Detail', 2, FALSE),
  ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222202', '/images/gallery-2.jpg', 'Pushpa Marquise Floral Diamond Necklace', 1, TRUE),
  ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222202', '/images/necklace-heritage.jpg', 'Pushpa Floral Platinum Edition', 2, FALSE),
  ('33333333-3333-3333-3333-333333333305', '22222222-2222-2222-2222-222222222203', '/images/necklace-heritage.jpg', 'Neelam Sapphire & Gold Leaf Collar', 1, TRUE),
  ('33333333-3333-3333-3333-333333333306', '22222222-2222-2222-2222-222222222204', '/images/gallery-1.jpg', 'Surya Graduated Solitaire Rivière', 1, TRUE),
  ('33333333-3333-3333-3333-333333333307', '22222222-2222-2222-2222-222222222205', '/images/earrings-chandbali.jpg', 'Noor Polki & Gold Chandbali Earrings', 1, TRUE),
  ('33333333-3333-3333-3333-333333333308', '22222222-2222-2222-2222-222222222206', '/images/ring-solitaire.jpg', 'Kaveri Emerald-Cut Solitaire Ring', 1, TRUE),
  ('33333333-3333-3333-3333-333333333309', '22222222-2222-2222-2222-222222222207', '/images/bangle-kundan.jpg', 'Maharani Kundan Heritage Kada Pair', 1, TRUE),
  ('33333333-3333-3333-3333-333333333310', '22222222-2222-2222-2222-222222222208', '/images/pendant-lotus.jpg', 'Padma Diamond Lotus Pendant', 1, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.product_variants (id, product_id, variant_name, metal_finish, size_label, price_delta_inr, stock_quantity, sku_suffix)
VALUES
  ('44444444-4444-4444-4444-444444444401', '22222222-2222-2222-2222-222222222201', '16-inch Royal Collar / 22K Yellow Gold', '22K Yellow Gold', '16 in', 0, 2, '16Y'),
  ('44444444-4444-4444-4444-444444444402', '22222222-2222-2222-2222-222222222201', '18-inch Extended Fit / 22K Antique Gold', '22K Antique Gold', '18 in', 25000, 1, '18A'),
  ('44444444-4444-4444-4444-444444444403', '22222222-2222-2222-2222-222222222202', '18K Champagne Gold', 'Champagne Gold', '16 in', 0, 4, 'CG'),
  ('44444444-4444-4444-4444-444444444404', '22222222-2222-2222-2222-222222222202', '950 Platinum Edition', 'Platinum', '16 in', 48000, 2, 'PT'),
  ('44444444-4444-4444-4444-444444444405', '22222222-2222-2222-2222-222222222206', 'Indian Size 12 / 18K Gold', '18K Yellow Gold', 'Size 12', 0, 2, 'S12'),
  ('44444444-4444-4444-4444-444444444406', '22222222-2222-2222-2222-222222222206', 'Indian Size 14 / 18K Gold', '18K Yellow Gold', 'Size 14', 0, 3, 'S14'),
  ('44444444-4444-4444-4444-444444444407', '22222222-2222-2222-2222-222222222207', 'Size 2.4', '22K Gold', '2.4', 0, 2, '24'),
  ('44444444-4444-4444-4444-444444444408', '22222222-2222-2222-2222-222222222207', 'Size 2.6', '22K Gold', '2.6', 0, 2, '26')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.reviews (id, product_id, reviewer_name, rating, title, comment, is_verified_purchase, is_approved)
VALUES
  ('55555555-5555-5555-5555-555555555501', '22222222-2222-2222-2222-222222222201', 'Ananya Singhania', 5, 'Breathtaking bridal heirloom', 'Wore the Rajwada Polki Haar for my Udaipur wedding. The articulation sits flush without feeling heavy, and the BIS hallmarking & certificate arrived in a velvet vault box.', TRUE, TRUE),
  ('55555555-5555-5555-5555-555555555502', '22222222-2222-2222-2222-222222222202', 'Meera Kapoor', 5, 'Light dances off every marquise leaf', 'The Pushpa necklace looks even more sculptural in person. Concierge sizing guidance over WhatsApp was effortless.', TRUE, TRUE),
  ('55555555-5555-5555-5555-555555555503', '22222222-2222-2222-2222-222222222205', 'Rhea Deshmukh', 5, 'True heritage craftsmanship', 'Impeccable finishing on the back as well as the front. Packaging and insured delivery were seamless.', TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_inr, max_discount_inr, is_active)
VALUES
  ('SHIV10', '10% privilege on orders above ₹1,00,000', 'percentage', 10, 100000, 50000, TRUE),
  ('ATELIER5000', 'Flat ₹5,000 off your first SHIV JEWELRY acquisition', 'fixed', 5000, 50000, NULL, TRUE)
ON CONFLICT (code) DO NOTHING;
