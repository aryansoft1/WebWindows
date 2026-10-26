-- Run once against the existing WebWindows mail database.
-- Existing QQ/Gmail accounts are backfilled with their previous fixed endpoints.
ALTER TABLE webwindows_mail_accounts
  ADD COLUMN imap_host VARCHAR(253) NOT NULL DEFAULT '',
  ADD COLUMN imap_port SMALLINT UNSIGNED NOT NULL DEFAULT 993,
  ADD COLUMN imap_security VARCHAR(8) NOT NULL DEFAULT 'ssl',
  ADD COLUMN smtp_host VARCHAR(253) NOT NULL DEFAULT '',
  ADD COLUMN smtp_port SMALLINT UNSIGNED NOT NULL DEFAULT 465,
  ADD COLUMN smtp_security VARCHAR(8) NOT NULL DEFAULT 'ssl';

UPDATE webwindows_mail_accounts
SET imap_host = CASE provider
      WHEN 'qq' THEN 'imap.qq.com'
      WHEN 'gmail' THEN 'imap.gmail.com'
      ELSE imap_host
    END,
    smtp_host = CASE provider
      WHEN 'qq' THEN 'smtp.qq.com'
      WHEN 'gmail' THEN 'smtp.gmail.com'
      ELSE smtp_host
    END,
    imap_port = 993,
    imap_security = 'ssl',
    smtp_port = 465,
    smtp_security = 'ssl';
