-- Generic starter colors so a new install isn't empty. Skipped if the painter already has colors,
-- and runs once, so removed colors stay removed.
INSERT INTO "colors" ("name", "hex", "family", "sort_order")
SELECT * FROM (VALUES
  ('Pure White', '#F7F7F2', 'white', 0),
  ('Warm White', '#F3EEE1', 'white', 1),
  ('Light Grey', '#C9CBC8', 'grey', 2),
  ('Charcoal', '#45494D', 'grey', 3),
  ('Sand', '#D6C3A1', 'beige', 4),
  ('Cream', '#EFE3C0', 'beige', 5),
  ('Butter Yellow', '#F2CF63', 'yellow', 6),
  ('Peach', '#EFB08C', 'orange', 7),
  ('Terracotta', '#B5654A', 'orange', 8),
  ('Brick Red', '#9E3B33', 'red', 9),
  ('Blush Pink', '#E3B7B5', 'pink', 10),
  ('Lavender', '#B3A7C9', 'purple', 11),
  ('Sky Blue', '#9CC3DB', 'blue', 12),
  ('Navy', '#232E5C', 'blue', 13),
  ('Sage', '#93A68C', 'green', 14),
  ('Forest Green', '#3F5E48', 'green', 15),
  ('Chocolate Brown', '#5E4234', 'brown', 16),
  ('Soft Black', '#222325', 'black', 17)
) AS starter
WHERE NOT EXISTS (SELECT 1 FROM "colors");
