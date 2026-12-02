-- Raw milk sale rules for all 50 states (for HUMAN consumption).
-- Sources (read 2026-12-02):
--   FTCLDF  https://www.farmtoconsumer.org/raw-milk-nation-interactive-map/  (page updated 2026-07-30)
--   RealMilk https://www.realmilk.com/real-milk-legal-map/                   (page updated 2026-02-24)
-- Rules: retail_legal = sold in stores · restricted = only on-farm / delivery / farmers markets / herd shares
--        banned = no legal sale for people. "Pet food only" counts as banned for people.
-- Where the two sources disagree, the STRICTER reading is stored (PRD §4.2).
-- ⚠ Verify at least CA and your demo state before presenting. Paste into Supabase → SQL Editor → Run. Safe to re-run.

insert into public.raw_milk_laws (state, raw_milk_rule, raw_dairy_rule, rule_detail, ftcldf_note, realmilk_note, last_checked) values
('AL','banned','banned','pet food only','Pet food only','Pet milk only; no human sales','2026-12-02'),
('AK','retail_legal','retail_legal','retail stores (registered) and herd shares','Retail yes (registration)','Retail if registered with DEC','2026-12-02'),
('AZ','retail_legal','retail_legal','retail stores (licensed)','Retail yes (permit)','Retail with license incl. cream, butter, kefir','2026-12-02'),
('AR','restricted','restricted','on-farm sales, farmers markets and delivery','On-farm and off-farm (incidental)','On-farm, farmers markets, delivery','2026-12-02'),
('CA','retail_legal','retail_legal','retail stores (licensed)','Retail yes','Retail legal incl. butter, cream, kefir','2026-12-02'),
('CO','restricted','restricted','herd shares','Herd shares only','Herd shares by statute','2026-12-02'),
('CT','retail_legal','retail_legal','retail stores (licensed) and herd shares','Retail yes (license)','Retail with registration','2026-12-02'),
('DE','restricted','restricted','on-farm sales and herd shares (permit)','On-farm and herd shares (permit)','Direct sales from permitted producers','2026-12-02'),
('FL','banned','banned','pet food only','Pet food only','Pet milk only; human sale illegal','2026-12-02'),
('GA','restricted','banned','on-farm sales (permit); other raw dairy not allowed','On-farm (license); non-milk dairy not addressed','On-farm with permit; other raw dairy illegal','2026-12-02'),
('HI','banned','banned','no legal sale','No legal sale','Human sales illegal; pet milk banned 2021','2026-12-02'),
('ID','retail_legal','retail_legal','retail stores (permit) and herd shares','Retail yes (permit)','Retail with permit','2026-12-02'),
('IL','restricted','restricted','on-farm sales (permit)','On-farm (milk and cream)','On-farm with permits','2026-12-02'),
('IN','banned','banned','pet food only','Pet food only; herd shares: no law','No herd share law; pet dairy legal','2026-12-02'),
('IA','restricted','restricted','on-farm sales, delivery and herd shares (small herds)','On-farm, delivery, herd shares','On-farm and delivery (10 or fewer animals)','2026-12-02'),
('KS','restricted','restricted','on-farm sales','On-farm incl. butter, cream','On-farm, no permit','2026-12-02'),
('KY','restricted','restricted','on-farm goat milk with a doctor''s recommendation','Goat milk on-farm with prescription','Goat milk with permit and physician note','2026-12-02'),
('LA','banned','banned','pet food only','Human sale illegal; pet food yes','Pet milk only; human sale illegal','2026-12-02'),
('ME','retail_legal','retail_legal','retail stores (licensed)','Retail yes (license)','Retail incl. butter, cream, kefir','2026-12-02'),
('MD','banned','banned','pet food only','Pet food only; herd shares prohibited','Sales illegal; pet milk if registered','2026-12-02'),
('MA','restricted','restricted','on-farm sales (registered)','On-farm','On-farm with certificate','2026-12-02'),
('MI','restricted','banned','herd shares (milk); other raw dairy not permitted','Herd shares; dairy products not permitted','Herd shares; court ruling on cream/butter','2026-12-02'),
('MN','restricted','restricted','on-farm sales','On-farm','On-farm incl. cream','2026-12-02'),
('MS','restricted','restricted','on-farm goat milk (small herds)','Goat milk on-farm','Goat milk on-farm (up to 9 goats)','2026-12-02'),
('MO','restricted','restricted','on-farm sales, delivery and farmers markets (permit)','On-farm and off-farm','On-farm, delivery, farmers markets with permit; no retail','2026-12-02'),
('MT','restricted','restricted','on-farm sales and delivery (small herds)','On-farm and delivery','Direct sales for small herds','2026-12-02'),
('NE','restricted','restricted','on-farm sales','On-farm','On-farm milk and cream','2026-12-02'),
('NV','banned','banned','legal only with county approval; no licensed dairies','Retail yes by statute (county commission)','De facto illegal; no licensed dairies','2026-12-02'),
('NH','retail_legal','retail_legal','retail stores (permit)','Retail yes (permit)','Retail with permit incl. butter, cream','2026-12-02'),
('NJ','banned','banned','pet food only','Pet food only','Pet milk only; human distribution illegal','2026-12-02'),
('NM','retail_legal','retail_legal','retail stores (permit)','Retail yes','Retail with permit incl. cream','2026-12-02'),
('NY','restricted','restricted','on-farm sales and herd shares (permit)','On-farm (permit); permits for fluid milk only','On-farm with permit; other dairy not described','2026-12-02'),
('NC','restricted','restricted','herd shares','Herd shares only','Herd shares legal for any raw dairy','2026-12-02'),
('ND','restricted','restricted','direct sales and herd shares (no stores)','On-farm and off-farm; herd shares','Unlicensed direct sales; herd shares','2026-12-02'),
('OH','restricted','restricted','herd shares','Herd shares (court ruling)','Herd shares by court and policy','2026-12-02'),
('OK','restricted','restricted','on-farm sales; off-farm with permit','On-farm incidental; off-farm with permit','On-farm up to 1,500 gal/mo','2026-12-02'),
('OR','restricted','restricted','goat and sheep milk in stores; cow milk on-farm only','Retail goat/sheep only; cow on-farm','Retail goat/sheep milk and cream with permit','2026-12-02'),
('PA','retail_legal','retail_legal','retail stores (permit)','Retail yes','Retail incl. restaurants with permit','2026-12-02'),
('RI','restricted','restricted','goat milk with a doctor''s prescription','Goat only with prescription','Goat milk with prescription only','2026-12-02'),
('SC','retail_legal','restricted','retail stores (permit); other raw dairy unclear','Retail yes (permit)','Retail with permit; cream/buttermilk only proposed (2020)','2026-12-02'),
('SD','restricted','restricted','on-farm sales and delivery (permit)','On-farm and delivery','On-farm and delivery incl. cream','2026-12-02'),
('TN','restricted','restricted','herd shares','Herd shares (statute)','Herd shares for any raw dairy','2026-12-02'),
('TX','restricted','restricted','on-farm sales and delivery (permit)','On-farm, delivery, herd shares','On-farm and delivery with permit','2026-12-02'),
('UT','retail_legal','retail_legal','retail stores (licensed), on-farm and herd shares','Retail yes','Retail with license','2026-12-02'),
('VT','restricted','restricted','on-farm sales and delivery','On-farm; delivery of advance orders','On-farm; farmers markets/delivery for larger producers','2026-12-02'),
('VA','banned','banned','pet food only','Sale illegal; pet food yes','Herd shares by VDACS policy; pet milk legal','2026-12-02'),
('WA','retail_legal','retail_legal','retail stores (licensed)','Retail yes (labeled)','Retail incl. cream; restaurants','2026-12-02'),
('WV','restricted','restricted','direct sales to consumers (labeled)','Retail yes','Direct sales; retail stores not explicit','2026-12-02'),
('WI','restricted','restricted','on-farm incidental sales and ownership shares','On-farm incidental only','On-farm incidental; ownership interest','2026-12-02'),
('WY','retail_legal','retail_legal','retail stores, on-farm, delivery and farmers markets','Retail yes','Retail, on-farm, delivery, farmers markets','2026-12-02')
on conflict (state) do update set
  raw_milk_rule = excluded.raw_milk_rule, raw_dairy_rule = excluded.raw_dairy_rule,
  rule_detail = excluded.rule_detail, ftcldf_note = excluded.ftcldf_note,
  realmilk_note = excluded.realmilk_note, last_checked = excluded.last_checked;
