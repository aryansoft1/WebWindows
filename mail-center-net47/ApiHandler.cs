using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Web;
using System.Web.Script.Serialization;
using MailKit;
using MailKit.Net.Pop3;
using MailKit.Net.Imap;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace WebWindows.MailCenter
{
 public sealed class ApiHandler : IHttpHandler
 {
  public bool IsReusable { get { return true; } }
  public void ProcessRequest(HttpContext c)
  {
   c.Response.ContentType="application/json; charset=utf-8"; var action=(c.Request["action"]??"health").ToLowerInvariant();
   if(action=="health"){ var health=AccountStore.HealthStatus(); Ok(c,"\"service\":\"WebWindows Mail Center\",\"mailKitVersion\":\""+typeof(IMailService).Assembly.GetName().Version+"\",\"configured\":"+(health=="ready"?"true":"false")+",\"configurationStatus\":\""+Esc(health)+"\""); return; }
   if(c.Request.HttpMethod!="POST"||c.Request.Headers["X-WebWindows-Mail-Center"]!="1"){Fail(c,403,"invalid mail center request");return;}
   var owner=GetOwner(c);
   if(String.IsNullOrWhiteSpace(owner)){ Fail(c,401,"login required"); return; }
   try {
    if(action=="account-save") { Save(c,owner); return; }
    if(action=="account-delete") { Delete(c,owner); return; }
    if(action=="accounts") { Accounts(c,owner); return; }
   if(action=="test-connection") { TestConnection(c); return; }
    if(action=="test-mailbox") { TestMailbox(c,owner); return; }
    if(action=="send") { Send(c,owner); return; }
    if(action=="inbox") { Inbox(c,owner); return; }
    if(action=="folder") { Folder(c,owner); return; }
    if(action=="message") { Message(c,owner); return; }
    if(action=="mark-read") { MarkRead(c,owner); return; }
    if(action=="move") { Move(c,owner); return; }
    Fail(c,404,"unknown action");
   } catch(Exception){ Fail(c,502,"mail center request failed"); }
  }
  static void Save(HttpContext c,string owner){
   string error;var account=BuildAccount(c,out error);if(account==null){Fail(c,400,error);return;}
   AccountStore.Save(owner,account);Ok(c,"\"saved\":true");
  }
  static MailAccount BuildAccount(HttpContext c,out string error){
   error=null;
   var provider=(c.Request.Form["provider"]??"auto").Trim().ToLowerInvariant();
   var email=(c.Request.Form["email"]??"").Trim().ToLowerInvariant();
   var password=c.Request.Form["appPassword"]??"";
   if(email.Length==0||email.Length>254||email.LastIndexOf('@')<1||email.LastIndexOf('@')==email.Length-1){error="invalid_mailbox";return null;}
   if(password.Length==0||password.Length>512){error="invalid_credential";return null;}
   if(provider!="auto"&&provider!="qq"&&provider!="gmail"&&provider!="custom"){error="provider_not_supported";return null;}
   var account=new MailAccount{Provider=provider,Email=email,DisplayName=c.Request.Form["displayName"]??email,Password=password};
   if(provider=="auto"){
    try{ApplyAutomaticMailSettings(account);}catch(ArgumentException){error="provider_not_supported";return null;}
   }else if(provider=="qq"){
    account.ImapHost="imap.qq.com";account.ImapPort=993;account.ImapSecurity="ssl";
    account.SmtpHost="smtp.qq.com";account.SmtpPort=465;account.SmtpSecurity="ssl";
   }else if(provider=="gmail"){
    account.ImapHost="imap.gmail.com";account.ImapPort=993;account.ImapSecurity="ssl";
    account.SmtpHost="smtp.gmail.com";account.SmtpPort=465;account.SmtpSecurity="ssl";
   }else{
    try{
     account.ImapHost=NormalizeMailHost(c.Request.Form["imapHost"]);account.ImapPort=ParsePort(c.Request.Form["imapPort"],993);account.ImapSecurity=NormalizeSecurity(c.Request.Form["imapSecurity"]);
     account.SmtpHost=NormalizeMailHost(c.Request.Form["smtpHost"]);account.SmtpPort=ParsePort(c.Request.Form["smtpPort"],465);account.SmtpSecurity=NormalizeSecurity(c.Request.Form["smtpSecurity"]);
    }catch(ArgumentException){error="invalid_server_settings";return null;}
   }
   return account;
  }
  static void ApplyAutomaticMailSettings(MailAccount account){
   var domain=account.Email.Substring(account.Email.LastIndexOf('@')+1).TrimEnd('.').ToLowerInvariant();
   IPAddress address;
   if(domain.Length==0||domain.Length>253||Uri.CheckHostName(domain)!=UriHostNameType.Dns||IPAddress.TryParse(domain,out address))throw new ArgumentException("invalid mailbox domain");
   account.Provider="custom";account.ImapPort=993;account.ImapSecurity="ssl";account.SmtpPort=465;account.SmtpSecurity="ssl";
   if(domain=="qq.com"){
    account.Provider="qq";account.ImapHost="imap.qq.com";account.SmtpHost="smtp.qq.com";
   }else if(domain=="gmail.com"||domain=="googlemail.com"){
    account.Provider="gmail";account.ImapHost="imap.gmail.com";account.SmtpHost="smtp.gmail.com";
   }else if(domain=="163.com"){
    account.ImapHost="imap.163.com";account.SmtpHost="smtp.163.com";
   }else if(domain=="126.com"){
    account.ImapHost="imap.126.com";account.SmtpHost="smtp.126.com";
   }else if(domain=="yeah.net"){
    account.ImapHost="imap.yeah.net";account.SmtpHost="smtp.yeah.net";
   }else if(domain=="outlook.com"||domain=="hotmail.com"||domain=="live.com"||domain=="msn.com"){
    account.ImapHost="outlook.office365.com";account.SmtpHost="smtp-mail.outlook.com";account.SmtpPort=587;account.SmtpSecurity="starttls";
   }else if(domain=="yahoo.com"){
    account.ImapHost="imap.mail.yahoo.com";account.SmtpHost="smtp.mail.yahoo.com";
   }else if(domain=="icloud.com"||domain=="me.com"||domain=="mac.com"){
    account.ImapHost="imap.mail.me.com";account.SmtpHost="smtp.mail.me.com";account.SmtpPort=587;account.SmtpSecurity="starttls";
   }else if(domain=="zoho.com"){
    account.ImapHost="imap.zoho.com";account.SmtpHost="smtp.zoho.com";
   }else{
    domain=NormalizeMailHost(domain);account.ImapHost="imap."+domain;account.SmtpHost="smtp."+domain;
   }
  }
  static void Delete(HttpContext c,string owner){ var id=c.Request.Form["accountId"]??""; if(id.Length==0){Fail(c,400,"accountId is required");return;} AccountStore.Delete(owner,id); Ok(c,"\"deleted\":true"); }
  static void Accounts(HttpContext c,string owner){var rows=AccountStore.List(owner);var json="";foreach(var a in rows){if(json.Length>0)json+=",";json+="{\"id\":\""+Esc(a.Id)+"\",\"provider\":\""+Esc(a.Provider)+"\",\"name\":\""+Esc(a.DisplayName)+"\",\"address\":\""+Esc(a.Email)+"\"}";}Ok(c,"\"accounts\":["+json+"]");}
  static string NormalizeMailHost(string value){
   var host=(value??"").Trim().TrimEnd('.');IPAddress address;
   if(host.Length==0||host.Length>253||host.IndexOf('.')<1||Uri.CheckHostName(host)!=UriHostNameType.Dns||IPAddress.TryParse(host,out address))throw new ArgumentException("invalid mail server host");
   var lower=host.ToLowerInvariant();
   foreach(var suffix in new[]{".localhost",".local",".internal",".lan",".home.arpa"})if(lower.EndsWith(suffix,StringComparison.Ordinal))throw new ArgumentException("invalid mail server host");
   if(lower=="localhost")throw new ArgumentException("invalid mail server host");
   return lower;
  }
  static int ParsePort(string value,int fallback){int port;if(String.IsNullOrWhiteSpace(value))return fallback;if(!Int32.TryParse(value,out port)||port<1||port>65535)throw new ArgumentException("invalid mail server port");return port;}
  static string NormalizeSecurity(string value){var security=(value??"ssl").Trim().ToLowerInvariant();if(security!="ssl"&&security!="starttls")throw new ArgumentException("invalid mail server security mode");return security;}
  static SecureSocketOptions SocketOptions(string security){return security=="starttls"?SecureSocketOptions.StartTls:SecureSocketOptions.SslOnConnect;}
  static bool IsPublicAddress(IPAddress address){
   if(address==null||IPAddress.IsLoopback(address))return false;
   if(address.AddressFamily==AddressFamily.InterNetworkV6){
    if(address.IsIPv4MappedToIPv6)return IsPublicAddress(address.MapToIPv4());
    var bytes=address.GetAddressBytes();
    if(bytes.Length!=16||bytes[0]<0x20||bytes[0]>0x3f)return false;
    if(bytes[0]==0x20&&bytes[1]==0x01&&((bytes[2]==0x00&&bytes[3]==0x00)||(bytes[2]==0x0d&&bytes[3]==0xb8)))return false;
    return true;
   }
   if(address.AddressFamily!=AddressFamily.InterNetwork)return false;
   var b=address.GetAddressBytes();
   if(b.Length!=4||b[0]==0||b[0]==10||b[0]==127||b[0]>=224)return false;
   if((b[0]==100&&b[1]>=64&&b[1]<=127)||(b[0]==169&&b[1]==254)||(b[0]==172&&b[1]>=16&&b[1]<=31)||(b[0]==192&&b[1]==168))return false;
   if((b[0]==192&&b[1]==0&&(b[2]==0||b[2]==2))||(b[0]==192&&b[1]==88&&b[2]==99)||(b[0]==198&&(b[1]==18||b[1]==19))||(b[0]==198&&b[1]==51&&b[2]==100)||(b[0]==203&&b[1]==0&&b[2]==113))return false;
   return true;
  }
  static void EnsurePublicMailHost(string host){var addresses=Dns.GetHostAddresses(host);if(addresses==null||addresses.Length==0)throw new InvalidOperationException("mail server host did not resolve");foreach(var address in addresses)if(!IsPublicAddress(address))throw new InvalidOperationException("custom mail server must resolve to a public address");}
  static void ConnectImap(ImapClient client,MailAccount account){client.Timeout=30000;if(account.Provider=="custom")EnsurePublicMailHost(account.ImapHost);client.Connect(account.ImapHost,account.ImapPort,SocketOptions(account.ImapSecurity));client.Authenticate(account.Email,account.Password);}
  static void ConnectSmtp(SmtpClient client,MailAccount account){client.Timeout=30000;if(account.Provider=="custom")EnsurePublicMailHost(account.SmtpHost);client.Connect(account.SmtpHost,account.SmtpPort,SocketOptions(account.SmtpSecurity));client.Authenticate(account.Email,account.Password);}
  static bool IsAuthenticationFailure(Exception error){
   for(var current=error;current!=null;current=current.InnerException){var type=current.GetType().Name;var message=(current.Message??"").ToLowerInvariant();if(type.IndexOf("authentication",StringComparison.OrdinalIgnoreCase)>=0||type.IndexOf("sasl",StringComparison.OrdinalIgnoreCase)>=0||message.Contains("authentication failed")||message.Contains("login failed")||message.Contains("invalid credentials")||message.Contains("535 ")||message.Contains("5.7.8"))return true;}
   return false;
  }
  static string ConnectionFailureCode(Exception error,string direction){
   if(IsAuthenticationFailure(error))return direction+"_auth_failed";
   for(var current=error;current!=null;current=current.InnerException)if(current is SocketException||current is TimeoutException||current is IOException)return direction+"_unavailable";
   return direction+"_failed";
  }
  static void TestConnection(HttpContext c){
   string error;var account=BuildAccount(c,out error);if(account==null){Fail(c,400,error);return;}
   int count;
   try{using(var imap=new ImapClient()){ConnectImap(imap,account);count=imap.Inbox.Count;imap.Disconnect(true);}}
   catch(Exception ex){Fail(c,502,ConnectionFailureCode(ex,"receive"));return;}
   try{using(var smtp=new SmtpClient()){ConnectSmtp(smtp,account);smtp.Disconnect(true);}}
   catch(Exception ex){Fail(c,502,ConnectionFailureCode(ex,"send"));return;}
   Ok(c,"\"provider\":\""+Esc(account.Provider)+"\",\"receiveConnected\":true,\"sendConnected\":true,\"messageCount\":"+count);
  }
  static IMailFolder MailFolder(ImapClient client,string name){ IMailFolder folder; if(name=="sent") folder=client.GetFolder(SpecialFolder.Sent); else if(name=="trash") folder=client.GetFolder(SpecialFolder.Trash); else if(name=="inbox"||String.IsNullOrEmpty(name)) folder=client.Inbox; else throw new ArgumentException("invalid folder"); if(folder==null) throw new NotSupportedException("mail provider does not expose the requested folder"); return folder; }
  static void TestMailbox(HttpContext c,string owner){var id=c.Request.Form["accountId"]??"";var account=AccountStore.Get(owner,id);if(account==null){Fail(c,404,"account not found");return;}int count;using(var imap=new ImapClient()){ConnectImap(imap,account);count=imap.Inbox.Count;imap.Disconnect(true);}using(var smtp=new SmtpClient()){ConnectSmtp(smtp,account);smtp.Disconnect(true);}Ok(c,"\"provider\":\""+Esc(account.Provider)+"\",\"imapAuthenticated\":true,\"smtpAuthenticated\":true,\"messageCount\":"+count);}
  static void Send(HttpContext c,string owner){
   var account=AccountStore.Get(owner,c.Request.Form["accountId"]??"");if(account==null){Fail(c,404,"account not found");return;}
   var to=(c.Request.Form["to"]??"").Trim();var subject=c.Request.Form["subject"]??"";var body=c.Request.Form["body"]??"";
   if(to.Length==0||to.Length>1024||subject.Length>998||body.Length==0||body.Length>1048576){Fail(c,400,"invalid message fields");return;}
   InternetAddressList recipients;if(!InternetAddressList.TryParse(to,out recipients)||recipients.Count==0){Fail(c,400,"invalid recipient address");return;}
   var message=new MimeMessage();message.From.Add(new MailboxAddress(account.DisplayName,account.Email));message.To.AddRange(recipients);message.Subject=subject;message.Body=new TextPart("plain"){Text=body};string id;
   using(var client=new SmtpClient()){ConnectSmtp(client,account);id=client.Send(message);client.Disconnect(true);}
   try{using(var imap=new ImapClient()){ConnectImap(imap,account);var sent=imap.GetFolder(SpecialFolder.Sent);if(sent!=null)sent.Append(message,MessageFlags.Seen);imap.Disconnect(true);}}catch{}
   Ok(c,"\"messageId\":\""+Esc(id)+"\"");
  }
  static string FolderJson(IMailFolder folder){ var from=Math.Max(0,folder.Count-30);var rows=folder.Fetch(from,-1,MessageSummaryItems.UniqueId|MessageSummaryItems.Envelope|MessageSummaryItems.InternalDate|MessageSummaryItems.Flags);var json="";foreach(var row in rows){if(json.Length>0)json+=",";var envelope=row.Envelope;var unread=!row.Flags.HasValue||!row.Flags.Value.HasFlag(MessageFlags.Seen);json+="{\"uid\":\""+Esc(row.UniqueId.ToString())+"\",\"read\":"+(unread?"false":"true")+",\"from\":\""+Esc(envelope==null||envelope.From==null?"":envelope.From.ToString())+"\",\"to\":\""+Esc(envelope==null||envelope.To==null?"":envelope.To.ToString())+"\",\"subject\":\""+Esc(envelope==null?"":envelope.Subject)+"\",\"date\":\""+Esc((row.InternalDate??DateTimeOffset.MinValue).ToUniversalTime().ToString("o"))+"\"}";}return json;}
  static void Inbox(HttpContext c,string owner){ Folder(c,owner,"inbox"); }
  static void Folder(HttpContext c,string owner){ Folder(c,owner,c.Request.Form["folder"]??"inbox"); }
  static void Folder(HttpContext c,string owner,string name){var account=AccountStore.Get(owner,c.Request.Form["accountId"]??"");if(account==null){Fail(c,404,"account not found");return;}using(var client=new ImapClient()){ConnectImap(client,account);var folder=MailFolder(client,name);folder.Open(FolderAccess.ReadOnly);var json=FolderJson(folder);client.Disconnect(true);Ok(c,"\"folder\":\""+Esc(name)+"\",\"messages\":["+json+"]");}}
  static void Message(HttpContext c,string owner){var account=AccountStore.Get(owner,c.Request.Form["accountId"]??"");UniqueId uid;if(account==null||!UniqueId.TryParse(c.Request.Form["uid"]??"",out uid)){Fail(c,400,"invalid message request");return;}using(var client=new ImapClient()){ConnectImap(client,account);var folder=MailFolder(client,c.Request.Form["folder"]??"inbox");folder.Open(FolderAccess.ReadWrite);var message=folder.GetMessage(uid);folder.AddFlags(uid,MessageFlags.Seen,true);client.Disconnect(true);Ok(c,"\"from\":\""+Esc(message.From.ToString())+"\",\"subject\":\""+Esc(message.Subject)+"\",\"date\":\""+Esc(message.Date.ToString("o"))+"\",\"body\":\""+Esc(message.TextBody??message.HtmlBody??"")+"\"");}}
  static void MarkRead(HttpContext c,string owner){var account=AccountStore.Get(owner,c.Request.Form["accountId"]??"");UniqueId uid;if(account==null||!UniqueId.TryParse(c.Request.Form["uid"]??"",out uid)){Fail(c,400,"invalid state request");return;}using(var client=new ImapClient()){ConnectImap(client,account);var folder=MailFolder(client,c.Request.Form["folder"]??"inbox");folder.Open(FolderAccess.ReadWrite);folder.AddFlags(uid,MessageFlags.Seen,true);client.Disconnect(true);}Ok(c,"\"read\":true");}
  static void Move(HttpContext c,string owner){var account=AccountStore.Get(owner,c.Request.Form["accountId"]??"");UniqueId uid;var from=c.Request.Form["fromFolder"]??"inbox";var target=c.Request.Form["toFolder"]??"trash";if(account==null||!UniqueId.TryParse(c.Request.Form["uid"]??"",out uid)){Fail(c,400,"invalid move request");return;}using(var client=new ImapClient()){ConnectImap(client,account);var source=MailFolder(client,from);var destination=MailFolder(client,target);source.Open(FolderAccess.ReadWrite);source.MoveTo(uid,destination);client.Disconnect(true);}Ok(c,"\"moved\":true");}
  static void Ok(HttpContext c,string extra){c.Response.Write("{\"ok\":true,"+extra+"}");}
  static void Fail(HttpContext c,int status,string text){c.Response.StatusCode=status;c.Response.Write("{\"ok\":false,\"error\":\""+Esc(text)+"\"}");}
  static string GetOwner(HttpContext context){
   var webRequest=(HttpWebRequest)WebRequest.Create(new Uri(context.Request.Url,"/api/session.asp"));
   webRequest.Method="GET";webRequest.Accept="application/json";webRequest.Timeout=10000;webRequest.ReadWriteTimeout=10000;
   webRequest.CachePolicy=new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore);
   var sessionCookies=new CookieContainer();
   foreach(var name in context.Request.Cookies.AllKeys){
    if(String.IsNullOrWhiteSpace(name)||!name.StartsWith("ASPSESSIONID",StringComparison.OrdinalIgnoreCase))continue;
    var cookie=context.Request.Cookies[name];
    if(cookie!=null&&!String.IsNullOrWhiteSpace(cookie.Value))sessionCookies.Add(new Cookie(name,cookie.Value,"/",context.Request.Url.DnsSafeHost));
   }
   if(sessionCookies.Count==0)return "";
   webRequest.CookieContainer=sessionCookies;
   try{
    using(var response=(HttpWebResponse)webRequest.GetResponse())
    using(var reader=new StreamReader(response.GetResponseStream())){
     var status=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(reader.ReadToEnd());
     object authenticatedValue,userValue,usernameValue;
     if(status==null||!status.TryGetValue("authenticated",out authenticatedValue)||!(authenticatedValue is bool)||!(bool)authenticatedValue||!status.TryGetValue("user",out userValue))return "";
     var user=userValue as Dictionary<string,object>;
     return user!=null&&user.TryGetValue("username",out usernameValue)?Convert.ToString(usernameValue):"";
    }
   }catch(WebException){return "";}
  }
  static string Esc(string s){return (s??"").Replace("\\","\\\\").Replace("\"","\\\"").Replace("\r"," ").Replace("\n"," ");}
 }
}
