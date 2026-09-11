-- ============================================================================
-- seed.sql — 初始内容（幂等，可重复执行）
--
-- 所有插入都带 on conflict 或 not exists 守卫，重复执行不会产生重复数据。
-- 这些是占位内容，用于验证渲染链路；真实内容在后台替换。
-- ============================================================================

insert into public.site_settings (id, site_title, site_subtitle, hero_name, hero_role, hero_tagline)
values (1, '作品集', 'AI 视觉创作', '你的名字', 'AI 视觉创作者', '电影 × AI × 叙事')
on conflict (id) do nothing;

insert into public.about_profile (id, headline, intro_md)
values (1, '用生成式 AI 做电影级的视觉叙事', '这里是个人介绍占位，请在后台「关于」页面替换。')
on conflict (id) do nothing;

insert into public.categories (slug, name, sort_order) values
  ('ai-video', 'AI 视频', 10),
  ('ai-drama', 'AI 漫剧', 20),
  ('storyboard', '分镜', 30),
  ('character-design', '角色设计', 40),
  ('scene-design', '场景设计', 50),
  ('ai-workflow', 'AI 工作流', 60),
  ('prompt-design', '提示词设计', 70),
  ('motion-design', '动态设计', 80)
on conflict (slug) do nothing;

insert into public.homepage_sections (key, title, subtitle, sort_order) values
  ('hero', null, null, 10),
  ('selected_works', '精选作品', '最能代表我的几件作品', 20),
  ('workflow', 'AI 工作流', '从想法到成片', 30),
  ('about_preview', '关于我', null, 40),
  ('skills', '技能与工具', null, 50),
  ('contact', '联系', null, 60)
on conflict (key) do nothing;

insert into public.workflow_steps (title, description, sort_order)
select v.title, v.description, v.sort_order
from (values
  ('想法',     '确定主题与情绪基调',       10),
  ('剧本',     '拆解成场次与镜头',         20),
  ('分镜',     '镜头语言与节奏设计',       30),
  ('角色设计', '形象、服装、转面',         40),
  ('场景设计', '环境、光线、氛围',         50),
  ('图像生成', '风格帧与关键帧迭代',       60),
  ('视频生成', '镜头运动与一致性控制',     70),
  ('配音与音效', '对白、环境声、音乐',     80),
  ('剪辑',     '节奏、调色、字幕',         90),
  ('成片',     '输出与交付',              100)
) as v(title, description, sort_order)
where not exists (select 1 from public.workflow_steps);

insert into public.skills (kind, group_name, name, sort_order)
select v.kind, v.group_name, v.name, v.sort_order
from (values
  ('skill', '视频生成', 'AI 视频生成',      10),
  ('skill', '视频生成', '镜头运动控制',      20),
  ('skill', '分镜',     '分镜设计',          30),
  ('skill', '设计',     '角色设计',          40),
  ('skill', '设计',     '场景设计',          50),
  ('tool',  '图像',     'Midjourney',       60),
  ('tool',  '视频',     'Kling',            70),
  ('tool',  '音频',     'ElevenLabs',       80),
  ('tool',  '剪辑',     'Premiere Pro',     90)
) as v(kind, group_name, name, sort_order)
where not exists (select 1 from public.skills);

insert into public.contact_channels (type, label, value, sort_order)
select v.type, v.label, v.value, v.sort_order
from (values
  ('email',  '邮箱', 'hello@example.com', 10),
  ('wechat', '微信', 'your-wechat-id',    20)
) as v(type, label, value, sort_order)
where not exists (select 1 from public.contact_channels);

insert into public.projects (
  slug, title, subtitle, year, category_id, role, tools, summary,
  published, featured, sort_order, published_at
)
select
  'sample-ai-film',
  '示例作品：竹林追逐',
  'AI 短片 · 3 分 20 秒',
  '2025',
  c.id,
  array['导演', '分镜', '图像生成', '视频生成', '剪辑'],
  array['Midjourney', 'Kling', 'ElevenLabs', 'Premiere Pro'],
  '这是种子数据，用于验证前台渲染链路。请在后台替换为真实作品。',
  true, true, 10, now()
from public.categories c
where c.slug = 'ai-video'
on conflict (slug) do nothing;

insert into public.project_blocks (project_id, type, sort_order, data)
select p.id, v.type, v.sort_order, v.data
from public.projects p
cross join (values
  ('heading',     10, '{"text": "创作背景", "level": 2}'::jsonb),
  ('text',        20, '{"body": "这是一段占位正文。真实内容在后台按模块编辑。"}'::jsonb),
  ('storyboard',  30, '{"layout": "grid", "items": []}'::jsonb),
  ('ai_workflow', 40, '{"steps": []}'::jsonb),
  ('divider',     50, '{"style": "line"}'::jsonb)
) as v(type, sort_order, data)
where p.slug = 'sample-ai-film'
  and not exists (select 1 from public.project_blocks b where b.project_id = p.id);