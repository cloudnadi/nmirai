-- Courses were fixed to N5, N4, N3 and N2. Let admin add others.
ALTER TABLE courses DROP CONSTRAINT courses_level_check;
ALTER TABLE voices DROP CONSTRAINT voices_level_check;

ALTER TABLE registrations DROP CONSTRAINT registrations_level_fkey;
ALTER TABLE registrations ADD CONSTRAINT registrations_level_fkey
  FOREIGN KEY (level) REFERENCES courses (level) ON UPDATE CASCADE;

ALTER TABLE courses
  ADD COLUMN slug      text,                        -- the last part of the page address
  ADD COLUMN position  integer NOT NULL DEFAULT 0,
  ADD COLUMN guide     text NOT NULL DEFAULT '',
  ADD COLUMN books     text NOT NULL DEFAULT '',    -- one per line: title | English title
  ADD COLUMN published boolean NOT NULL DEFAULT true;

UPDATE courses SET slug = lower(level);
UPDATE courses SET position = 1, guide = 'I am new to Japanese', books =
'みんなの日本語 初級I 第2版 本冊 | Minna no Nihongo Elementary I, main textbook
みんなの日本語 初級I 第2版 書いて覚える文型練習帳 | Minna no Nihongo Elementary I, sentence pattern workbook
漢字マスター N5 | Kanji Master N5' WHERE level = 'N5';
UPDATE courses SET position = 2, guide = 'I have N5, or 150 hours of N5 study', books =
'みんなの日本語 初級II 第2版 本冊 | Minna no Nihongo Elementary II, main textbook
みんなの日本語 初級II 第2版 書いて覚える練習帳 | Minna no Nihongo Elementary II, workbook
漢字マスター N4 | Kanji Master N4' WHERE level = 'N4';
UPDATE courses SET position = 3, guide = 'I have passed N4', books =
'みんなの日本語 中級I 本冊 | Minna no Nihongo Intermediate I, main textbook
JLPT 文法 N3 ポイント&プラクティス | JLPT Grammar N3, Point & Practice
漢字マスター N3 | Kanji Master N3' WHERE level = 'N3';
UPDATE courses SET position = 4, guide = 'I have passed N3', books =
'TRY N2
タスクベースで学ぶ日本語 中級3 | Task-Based Learning Japanese, Intermediate 3' WHERE level = 'N2';

ALTER TABLE courses ALTER COLUMN slug SET NOT NULL, ADD CONSTRAINT courses_slug_key UNIQUE (slug);
