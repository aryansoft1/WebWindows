# 讯址中心（.NET Framework 4.7）

构建后，把 `Api.ashx` 上传到虚拟主机的 `/mail-center/`；由于当前站点的 `/mail-center/` 不是独立 ASP.NET 应用，构建产物中的全部 DLL 必须上传到网站根目录的 `/bin/`。

新增服务器参数前，已有数据库需先执行一次 `migration-custom-imap-smtp.sql`。新数据库直接执行 `schema.sql` 即可。讯址设置增加“自定义 IMAP/SMTP”，默认填入 163 邮箱服务器；也可改用其他公开邮件服务商的主机名、端口与 SSL/TLS 或 STARTTLS。连接测试只做 IMAP、SMTP 登录验证，不会发送邮件。

验证地址：`https://你的域名/mail-center/Api.ashx?action=health`

期望结果中应有 `"ok":true` 与 `mailKitVersion`。讯筒采用 SMTP 发信与 IMAP 收信，因此已读状态会同步回邮件服务商；邮箱授权码仅在用户提交时传至讯址中心，服务端以加密形式保存，前端和浏览器本地存储均不保存授权码。自定义主机必须是可解析到公网 IP 的 DNS 主机名；不接受明文认证或指向内网的目标。
