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
assert.match(html, /id="mailbox-address-provider" type="hidden" value="auto"/, 'mail service should be auto-detected instead of asking users to choose it');
assert.doesNotMatch(html, /<select id="mailbox-address-provider"/, 'provider selection should not be exposed in the standard setup flow');
assert.match(html, /高级设置（仅在自动连接失败时使用）/, 'manual server fields must be kept behind an advanced disclosure');
assert.match(html, /desktalk\.js\?v=20261026-mail-setup-1/, 'mail settings change must invalidate the cached desktop script');
assert.match(client, /'163\.com':\{name:'163 邮箱',imapHost:'imap\.163\.com',smtpHost:'smtp\.163\.com'/, 'automatic provider detection should include 163 mailbox');
assert.match(client, /provider=manualSettings\?'custom':'auto'/, 'mail setup should auto-detect unless advanced settings are open');
assert.match(client, /payload\.imapHost=imapHost[\s\S]*payload\.smtpHost=smtpHost/, 'manual server settings must remain available in advanced setup');
assert.match(client, /mailCenter\('test-connection',payload\)[\s\S]*mailCenter\('account-save',payload\)/, 'credentials must be tested before they are saved');
assert.match(client, /邮箱已连接，可以收信和发信/, 'success state should be phrased in user terms');

for (const action of ['account-save', 'account-delete', 'accounts', 'test-connection', 'send', 'folder', 'message', 'mark-read', 'move']) {
  assert.match(handler, new RegExp(`action==["']${action}["']`), `missing mail-center action: ${action}`);
  assert.match(client, new RegExp(`mailCenter\\(["']${action}["']`), `mailbox client does not call: ${action}`);
}
assert.match(handler, /action==["']test-mailbox["']/, 'saved-account connection check should remain available');

assert.match(client, /loadRemoteAccounts\(true\)/, 'saved accounts must bypass the initial empty-account cache');
assert.match(client, /!selectedAddress\.remote/, 'local legacy addresses must be removable without a remote API call');
assert.match(handler, /X-WebWindows-Mail-Center/, 'mail-center mutation header guard is missing');
assert.match(handler, /var owner=GetOwner\(c\)/, 'mail-center must resolve the authenticated server session');
assert.match(handler, /static string GetOwner\(HttpContext context\)/, 'mail-center must validate the WebWindows server session');
assert.match(handler, /\/api\/session\.asp/, 'mail-center must validate the WebWindows login with the server session endpoint');
assert.match(handler, /StartsWith\("ASPSESSIONID"/, 'mail-center must forward the classic ASP session cookie');
assert.match(handler, /status\.TryGetValue\("authenticated"/, 'mail-center must reject unauthenticated server sessions');
assert.match(handler, /provider!="auto"&&provider!="qq"&&provider!="gmail"&&provider!="custom"/, 'API must accept automatic, built-in, and custom providers while rejecting unknown providers');
assert.match(handler, /ApplyAutomaticMailSettings\(account\)/, 'API must resolve common mailbox settings from the email domain');
assert.match(handler, /domain=="163\.com"/, 'API must configure 163 mailboxes automatically');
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
const testConnection = handler.match(/static void TestConnection\([\s\S]*?\n  static IMailFolder/);
assert.ok(testConnection, 'unsaved mailbox connection test action is missing');
assert.match(testConnection[0], /BuildAccount[\s\S]*ConnectImap[\s\S]*ConnectSmtp/, 'new mailbox credentials must be tested for receive and send');
assert.doesNotMatch(testConnection[0], /AccountStore\.Save|\.Send\(/, 'connection test must not save credentials or send a test email');
assert.match(handler, /ConnectionFailureCode\(ex,"receive"\)/, 'connection failures should return a safe, user-mappable receive status');
assert.match(handler, /ConnectionFailureCode\(ex,"send"\)/, 'connection failures should return a safe, user-mappable send status');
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
