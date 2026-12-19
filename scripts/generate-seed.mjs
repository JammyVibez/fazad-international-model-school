import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const content = JSON.parse(readFileSync(resolve('src/data/defaults.json'), 'utf8'));
const gallery = JSON.parse(readFileSync(resolve('src/data/seedGallery.json'), 'utf8'));
const posts = JSON.parse(readFileSync(resolve('src/data/seedPosts.json'), 'utf8'));
const school = JSON.parse(readFileSync(resolve('src/data/seedSchool.json'), 'utf8'));

const q = (value) => `'${String(value ?? '').replace(/'/g, "''")}'`;
const json = JSON.stringify(content, null, 2);

let sql = `-- FAZAD International Model School — seed data
-- Run supabase/schema.sql first, then run this file in the Supabase SQL Editor.
-- Safe to re-run: existing rows with the same id are updated.

insert into public.site_content (id, data)
values ('main', $fazad_json$${json}$fazad_json$::jsonb)
on conflict (id) do update set data = excluded.data, updated_at = now();

`;

sql += 'insert into public.gallery_items (id, title, category, image_url, description, sort_order, is_published) values\n';
sql += gallery
  .map(
    (g) =>
      `  (${q(g.id)}, ${q(g.title)}, ${q(g.category)}, ${q(g.image_url)}, ${q(g.description)}, ${Number(g.sort_order) || 0}, ${g.is_published ? 'true' : 'false'})`,
  )
  .join(',\n');
sql += `\non conflict (id) do update set
  title = excluded.title,
  category = excluded.category,
  image_url = excluded.image_url,
  description = excluded.description,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;

`;

sql += 'insert into public.posts (id, title, slug, excerpt, content, category, image_url, event_date, is_published, is_featured) values\n';
sql += posts
  .map(
    (p) =>
      `  (${q(p.id)}, ${q(p.title)}, ${q(p.slug)}, ${q(p.excerpt)}, ${q(p.content)}, ${q(p.category)}, ${q(p.image_url)}, ${p.event_date ? `${q(p.event_date)}::date` : 'null'}, ${p.is_published ? 'true' : 'false'}, ${p.is_featured ? 'true' : 'false'})`,
  )
  .join(',\n');
sql += `\non conflict (id) do update set
  title = excluded.title,
  slug = excluded.slug,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category = excluded.category,
  image_url = excluded.image_url,
  event_date = excluded.event_date,
  is_published = excluded.is_published,
  is_featured = excluded.is_featured;

`;

sql += '-- School services: notices, e-learning, results, PINs and store products\n\n';
sql += 'insert into public.notices (id, title, content, target_audience, target_class, priority, is_published, published_at, expires_at) values\n';
sql += school.notices
  .map(
    (n) =>
      `  (${q(n.id)}, ${q(n.title)}, ${q(n.content)}, ${q(n.target_audience)}, ${q(n.target_class)}, ${q(n.priority)}, ${n.is_published ? 'true' : 'false'}, ${q(n.published_at)}::date, ${n.expires_at ? q(n.expires_at) + '::date' : 'null'})`,
  )
  .join(',\n');
sql += `\non conflict (id) do update set\n  title = excluded.title, content = excluded.content, target_audience = excluded.target_audience, target_class = excluded.target_class, priority = excluded.priority, is_published = excluded.is_published, published_at = excluded.published_at, expires_at = excluded.expires_at;\n\n`;

sql += 'insert into public.learning_resources (id, title, description, type, url, subject, class_level) values\n';
sql += school.resources
  .map((r) => `  (${q(r.id)}, ${q(r.title)}, ${q(r.description)}, ${q(r.type)}, ${q(r.url)}, ${q(r.subject)}, ${q(r.class_level)})`)
  .join(',\n');
sql += `\non conflict (id) do update set\n  title = excluded.title, description = excluded.description, type = excluded.type, url = excluded.url, subject = excluded.subject, class_level = excluded.class_level;\n\n`;

sql += 'insert into public.assignments (id, title, instructions, subject, class_level, due_date) values\n';
sql += school.assignments
  .map((a) => `  (${q(a.id)}, ${q(a.title)}, ${q(a.instructions)}, ${q(a.subject)}, ${q(a.class_level)}, ${q(a.due_date)}::date)`)
  .join(',\n');
sql += `\non conflict (id) do update set\n  title = excluded.title, instructions = excluded.instructions, subject = excluded.subject, class_level = excluded.class_level, due_date = excluded.due_date;\n\n`;

sql += 'insert into public.results (id, admission_number, student_name, class_level, subject, session, term, ca1, ca2, exam) values\n';
sql += school.results
  .map(
    (r) =>
      `  (${q(r.id)}, ${q(r.admission_number)}, ${q(r.student_name)}, ${q(r.class_level)}, ${q(r.subject)}, ${q(r.session)}, ${q(r.term)}, ${Number(r.ca1)}, ${Number(r.ca2)}, ${Number(r.exam)})`,
  )
  .join(',\n');
sql += `\non conflict (id) do update set\n  admission_number = excluded.admission_number, student_name = excluded.student_name, class_level = excluded.class_level, subject = excluded.subject, session = excluded.session, term = excluded.term, ca1 = excluded.ca1, ca2 = excluded.ca2, exam = excluded.exam;\n\n`;

sql += 'insert into public.attendance (id, admission_number, student_name, class_level, date, status, marked_by, created_at) values\n';
sql += (school.attendance ?? [])
  .map(
    (a) =>
      `  (${q(a.id)}, ${q(a.admission_number)}, ${q(a.student_name)}, ${q(a.class_level)}, ${q(a.date)}::date, ${q(a.status)}, ${q(a.marked_by)}, ${a.created_at ? q(a.created_at) + '::timestamptz' : 'now()'})`,
  )
  .join(',\n');
sql += `\non conflict (id) do update set\n  admission_number = excluded.admission_number, student_name = excluded.student_name, class_level = excluded.class_level, date = excluded.date, status = excluded.status, marked_by = excluded.marked_by;\n\n`;

sql += 'insert into public.issued_pins (id, code, type, status, expires_at, student_email, order_id, used_at) values\n';
sql += school.pins
  .map(
    (p) =>
      `  (${q(p.id)}, ${q(p.code)}, ${q(p.type)}, ${q(p.status)}, ${q(p.expires_at)}::date, ${q(p.student_email)}, ${p.order_id ? q(p.order_id) : 'null'}, ${p.used_at ? q(p.used_at) + '::timestamptz' : 'null'})`,
  )
  .join(',\n');
sql += `\non conflict (id) do update set\n  code = excluded.code, type = excluded.type, status = excluded.status, expires_at = excluded.expires_at, student_email = excluded.student_email, order_id = excluded.order_id, used_at = excluded.used_at;\n\n`;

sql += 'insert into public.products (id, name, description, category, price, stock, image_url, is_active) values\n';
sql += school.products
  .map(
    (p) =>
      `  (${q(p.id)}, ${q(p.name)}, ${q(p.description)}, ${q(p.category)}, ${Number(p.price)}, ${Number(p.stock)}, ${q(p.image_url)}, ${p.is_active ? 'true' : 'false'})`,
  )
  .join(',\n');
sql += `\non conflict (id) do update set\n  name = excluded.name, description = excluded.description, category = excluded.category, price = excluded.price, stock = excluded.stock, image_url = excluded.image_url, is_active = excluded.is_active;\n\n`;

sql += 'insert into public.direct_messages (id, sender_id, sender_name, sender_role, recipient_id, recipient_name, subject, body, is_read, created_at) values\n';
sql += (school.directMessages ?? [])
  .map(
    (m) =>
      `  (${q(m.id)}, ${q(m.sender_id)}, ${q(m.sender_name)}, ${q(m.sender_role)}, ${q(m.recipient_id)}, ${q(m.recipient_name)}, ${q(m.subject)}, ${q(m.body)}, ${m.is_read ? 'true' : 'false'}, ${m.created_at ? q(m.created_at) + '::timestamptz' : 'now()'})`,
  )
  .join(',\n');
sql += `\non conflict (id) do update set\n  sender_name = excluded.sender_name, sender_role = excluded.sender_role, recipient_name = excluded.recipient_name, subject = excluded.subject, body = excluded.body, is_read = excluded.is_read;\n\n`;

sql += '-- Promote your first administrator after creating the user in Authentication > Users:\n-- update public.profiles set role = \'admin\' where email = \'your-admin@email.com\';\n-- Teacher account: update public.profiles set role = \'teacher\', class_level = \'JSS 2A\' where email = \'teacher@email.com\';\n-- Student account: update public.profiles set role = \'student\', admission_number = \'FZ/2026/001\', class_level = \'JSS 2A\' where email = \'student@email.com\';\n';

writeFileSync(resolve('supabase/seed.sql'), sql);
console.log(
  `Wrote supabase/seed.sql (${gallery.length} gallery items, ${posts.length} posts, ${school.notices.length} notices, ${school.resources.length} resources, ${school.assignments.length} assignments, ${school.results.length} results, ${(school.attendance ?? []).length} attendance records, ${(school.directMessages ?? []).length} direct messages, ${school.pins.length} pins, ${school.products.length} products)`,
);
