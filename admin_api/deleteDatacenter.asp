<%@LANGUAGE="VBSCRIPT" CODEPAGE="65001"%>
<!--#include file="../inc/conn.asp"-->
<!--#include file="../inc/admin-security.asp"-->
<%
Response.ContentType = "application/json"
AdminSecurityRequireMutation "system-manager", "delete-datacenter"

Dim id, lookupCmd, lookupRs, repositoryKey, usageRs
id = 0
If IsNumeric(Request.Form("id")) Then
  On Error Resume Next
  id = CLng(Request.Form("id"))
  Err.Clear
  On Error GoTo 0
End If

If id = 0 Then
  AdminSecurityFail 400, "DATACENTER_ID_REQUIRED", "缺少数据中心编号。", "valid", "same-origin"
End If

Set lookupCmd = Server.CreateObject("ADODB.Command")
With lookupCmd
  .ActiveConnection = conn
  .CommandText = "SELECT repository_key FROM webwindows_datacenters WHERE id=? LIMIT 1"
  .CommandType = 1
  .Parameters.Append .CreateParameter(, 3, 1, , id)
  Set lookupRs = .Execute
End With
If lookupRs.EOF Then
  lookupRs.Close
  AdminSecurityFail 404, "DATACENTER_NOT_FOUND", "数据中心不存在。", "valid", "same-origin"
End If
repositoryKey = CStr(lookupRs("repository_key") & "")
lookupRs.Close
Set lookupRs = Nothing
Set lookupCmd = Nothing
If repositoryKey <> "" Then
  Set usageRs = conn.Execute("SELECT COUNT(*) AS release_count FROM webwindows_published_releases " & _
    "WHERE data_center_key='" & Replace(repositoryKey, "'", "''") & "'")
  If CLng(usageRs("release_count")) > 0 Then
    usageRs.Close
    AdminSecurityFail 409, "DATACENTER_IN_USE", "仍有已发布功能归属此数据中心，请先迁移归属。", "valid", "same-origin"
  End If
  usageRs.Close
  Set usageRs = Nothing
End If

On Error Resume Next
Set lookupCmd = Server.CreateObject("ADODB.Command")
With lookupCmd
  .ActiveConnection = conn
  .CommandText = "DELETE FROM webwindows_datacenters WHERE id=?"
  .CommandType = 1
  .Parameters.Append .CreateParameter(, 3, 1, , id)
  .Execute
End With

If Err.Number <> 0 Then
  Err.Clear
  On Error GoTo 0
  AdminSecurityFail 500, "DATACENTER_DELETE_FAILED", "数据中心删除失败。", "valid", "same-origin"
Else
  Set lookupCmd = Nothing
  On Error GoTo 0
  AdminSecurityAudit "delete-datacenter", "success", "valid", AdminSecurityOriginCategory()
  Response.Write "{""success"":true}"
End If
%>
