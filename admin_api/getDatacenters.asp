<%@LANGUAGE="VBSCRIPT" CODEPAGE="65001"%>
<!--#include file="../inc/conn.asp"-->
<!--#include file="../inc/json-charset.asp"-->
<!--#include file="../inc/admin-security.asp"-->
<%
Response.CodePage = 65001
AdminSecurityRequireRead "system-manager", "get-datacenters"
Dim rs, json, enabledValue, checkTime, quotaValue, apiKeyConfigured
Set rs = conn.Execute("SELECT id,name,api_url,api_key,enabled,description,status," & _
  "last_check_time,last_check_detail,user_quota_mb,repository_key," & _
  "function_repository_enabled,function_repository_url FROM webwindows_datacenters ORDER BY id ASC")
json = "["
Do Until rs.EOF
  If Len(json) > 1 Then json = json & ","
  enabledValue = "false"
  If CBool(rs("enabled")) Then enabledValue = "true"
  checkTime = ""
  If Not IsNull(rs("last_check_time")) Then checkTime = CStr(rs("last_check_time"))
  quotaValue = 1024
  If Not IsNull(rs("user_quota_mb")) Then quotaValue = CLng(rs("user_quota_mb"))
  apiKeyConfigured = "false"
  If Len(Trim(CStr(rs("api_key") & ""))) >= 32 Then apiKeyConfigured = "true"
  Dim functionRepositoryValue
  functionRepositoryValue = "false"
  If CBool(rs("function_repository_enabled")) And Len(Trim(CStr(rs("function_repository_url") & ""))) > 0 Then functionRepositoryValue = "true"
  json = json & "{""id"":" & CLng(rs("id")) & _
    ",""name"":""" & AdminSecurityJson(rs("name")) & _
    """,""api_url"":""" & AdminSecurityJson(rs("api_url")) & _
    """,""api_key_configured"":" & apiKeyConfigured & _
    ",""enabled"":" & enabledValue & _
    ",""description"":""" & AdminSecurityJson(rs("description")) & _
    """,""user_quota_mb"":" & quotaValue & _
    ",""repository_key"":""" & AdminSecurityJson(rs("repository_key")) & _
    """,""function_repository_enabled"":" & functionRepositoryValue & _
    ",""function_repository_url"":""" & AdminSecurityJson(rs("function_repository_url")) & _
    ",""last_check_time"":""" & AdminSecurityJson(checkTime) & _
    """,""last_check_detail"":""" & AdminSecurityJson(rs("last_check_detail")) & _
    """,""status"":""" & AdminSecurityJson(rs("status")) & """}"
  rs.MoveNext
Loop
rs.Close
Response.Write json & "]"
%>
