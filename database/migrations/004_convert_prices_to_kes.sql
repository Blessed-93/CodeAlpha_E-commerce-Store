-- Exchange-rate snapshot: USD 1 = KES 130.378 on 2026-12-22.
-- Catalog prices are rounded to the nearest KSh 50; order snapshots retain cents.
UPDATE products
SET price = round(price * 130.378 / 50) * 50;

UPDATE order_items
SET unit_price = round(unit_price * 130.378, 2),
    subtotal = round(unit_price * 130.378, 2) * quantity;

UPDATE orders
SET total_amount = (
  SELECT COALESCE(SUM(order_items.subtotal), 0)
  FROM order_items
  WHERE order_items.order_id = orders.id
);
