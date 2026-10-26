import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('index.html');
const client = read('assets/js/desktalk.js');
const handler = read('mail-center-net47/ApiHandler.cs');
const store = read('mail-center-net47/AccountStore.cs');
const config = read('web.config');
const schema = read('mail-center-net47/schema.sql');
const migration = read('mail-center-net47/migration-custom-imap-smtp.sql');

for (const id of ['mailbox-inbox-list', 'mailbox-sent-list', 'mailbox-trash-list', 'mailbox-compose-form', 'mailbox-address-form', 'mailbox-custom-server-config', 'mailbox-imap-host', 'mailbox-imap-port', 'mailbox-imap-security', 'mailbox-smtp-host', 'mailbox-smtp-port', 'mailbox-smtp-security']) {
  assert.match(html, new RegExp(`id=["']${id}["']`), `missing mailbox UI contract: ${id}`);
}
assert.match(html, /option value="custom"/, 'custom IMAP/SMTP provider option is missing');
assert.match(html, /desktalk\.js\?v=20261026-custom-mail-1/, 'mail settings change must invalidate the cached desktop script');
assert.match(client, /custom:\{imapHost:'imap\.163\.com'.*smtpHost:'smtp\.163\.com'/, 'custom provider should default to 163 mail endpoints');
assert.match(client, /provider==='custom'/, 'custom provider input validation is missing');
assert.match(client, /imapSecurity:imapSecurity.*smtpHost:smtpHost.*smtpPort:smtpPort.*smtpSecurity:smtpSecurity/, 'server settings must be sent with the account');

for (const action of ['account-save', 'account-delete', 'accounts', 'test-mailbox', 'send', 'folder', 'message', 'mark-read', 'move']) {
  assert.match(handler, new RegExp(`action==["']${action}["']`), `missing mail-center action: ${action}`);
  assert.match(client, new RegExp(`mailCenter\\(["']${action}["']`), `mailbox client does not call: ${action}`);
}

assert.match(client, /loadRemoteAccounts\(true\)/, 'saved accounts must bypass the initial empty-account cache');
assert.match(client, /!selectedAddress\.remote/, 'local legacy addresses must be removable without a remote API call');
assert.match(handler, /X-WebWindows-Mail-Center/, 'mail-center mutation header guard is missing');
assert.match(handler, /var owner=GetOwner\(c\)/, 'mail-center must resolve the authenticated server session');
assert.match(handler, /static string GetOwner\(HttpContext context\)/, 'mail-center must validate the WebWindows server session');
assert.match(handler, /\/api\/session\.asp/, 'mail-center must validate the WebWindows login with the server session endpoint');
assert.match(handler, /StartsWith\("ASPSESSIONID"/, 'mail-center must forward the classic ASP session cookie');
assert.match(handler, /status\.TryGetValue\("authenticated"/, 'mail-center must reject unauthenticated server sessions');
assert.match(handler, /provider!="qq"&&provider!="gmail"&&provider!="custom"/, 'API must accept custom mail providers while rejecting unknown providers');
assert.match(handler, /client\.Connect\(account\.ImapHost,account\.ImapPort,SocketOptions\(account\.ImapSecurity\)\)/, 'IMAP connections must use per-account settings');
assert.match(handler, /client\.Connect\(account\.SmtpHost,account\.SmtpPort,SocketOptions\(account\.SmtpSecurity\)\)/, 'SMTP connections must use per-account settings');
assert.match(handler, /SecureSocketOptions\.StartTls/, 'STARTTLS transport mode is missing');
assert.match(handler, /EnsurePublicMailHost/, 'custom host SSRF guard is missing');
assert.match(store, /Id=Convert\.ToString\(row\.GetValue\(0\)\)/, 'MySQL Guid account IDs must be converted when loading an account');
assert.match(store, /Id=Convert\.ToString\(rows\.GetValue\(0\)\)/, 'MySQL Guid account IDs must be converted when listing accounts');
const testMailbox = handler.match(/static void TestMailbox\([\s\S]*?\n  static void Send/);
assert.ok(testMailbox, 'mailbox connection test action is missing');
assert.match(testMailbox[0], /ConnectImap[\s\S]*ConnectSmtp/, 'connection test must authenticate both IMAP and SMTP');
assert.doesNotMatch(testMailbox[0], /\.Send\(/, 'connection test must not send a test email');
for (const column of ['imap_host', 'imap_port', 'imap_security', 'smtp_host', 'smtp_port', 'smtp_security']) {
  assert.match(store, new RegExp(column), `account store does not persist ${column}`);
  assert.match(schema, new RegExp(column), `new-install schema is missing ${column}`);
  assert.match(migration, new RegExp(`ADD COLUMN ${column}`), `existing database migration is missing ${column}`);
}
assert.match(migration, /WHEN 'qq' THEN 'imap\.qq\.com'/, 'migration must preserve existing QQ endpoints');
assert.match(migration, /WHEN 'gmail' THEN 'imap\.gmail\.com'/, 'migration must preserve existing Gmail endpoints');
assert.match(store, /encrypted_password/, 'mail credentials must be stored encrypted');
assert.doesNotMatch(client, /localStorage\.setItem\([^\n]*(appPassword|password)/, 'mail authorization codes must not be written to localStorage');

const keyMatch = config.match(/key="MailCenterEncryptionKeyBase64"\s+value="([^"]*)"/);
assert.ok(keyMatch, 'mail-center encryption configuration entry is missing');
assert.equal(keyMatch[1], '', 'repository web.config must not contain a real mail encryption key');

console.log('mailbox center smoke: ok');
