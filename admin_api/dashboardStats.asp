<%@LANGUAGE="VBSCRIPT" CODEPAGE="65001"%>
<!--#include file="../inc/conn.asp"-->
<!--#include file="../inc/json-charset.asp"-->
<!--#include file="../inc/admin-security.asp"-->
<%
Response.CodePage = 65001
AdminSecurityRequireRead "system-manager", "dashboard-stats"

' 主节点资料目录候选。第一个存在且可读的就是主节点资料根。
' 历史上这里写的是 Server.MapPath("../file")，站点上并不存在 /file，
' 导致仪表盘长期显示“不可用”；真正的主节点资料根是 /cloud/file
' （与 inc/sysinfo.asp、cloud/browser/manage.html 一致）。
Const DASHBOARD_FILE_ROOT_FALLBACK = "/cloud/file"
Const DASHBOARD_FILE_SCAN_NODE_BUDGET = 20000
' 统计口径变化时必须换版本号，否则会命中旧结构留下的 Application 缓存。
Const DASHBOARD_FILE_CACHE_VERSION = "2"

Dim fileScanNodes
Dim fileScanPartial
Dim fileScanPartialReason
Dim fileRootPhysical
Dim fileRootVirtual

Sub ResetFileScan()
  fileScanNodes = 0
  fileScanPartial = False
  fileScanPartialReason = ""
End Sub

Sub MarkFileScanPartial(ByVal reason)
  If Not fileScanPartial Then
    fileScanPartial = True
    fileScanPartialReason = reason
  End If
End Sub

' 单个文件或子目录不可读时只跳过该条目并标记为部分统计，
' 不再像旧实现那样因为任意一个子目录出错就丢弃整个数字。
Function CountFiles(ByVal folder, ByVal relativePath)
  Dim item, child, name, total, childPath, childCount
  Dim filesProbe, foldersProbe, label
  total = 0
  label = relativePath
  If label = "" Then label = "/"
  On Error Resume Next
  ' 先探测目录本身是否可读。直接进 For Each 时 VBScript 会把取集合的
  ' 错误吞掉、留下一个空集合，管理员只会看到「有文件条目不可读」这种
  ' 说不清位置的提示。
  Err.Clear
  Set filesProbe = Nothing
  Set filesProbe = folder.Files
  If Err.Number <> 0 Then
    Err.Clear
    MarkFileScanPartial label & " 不可读，已跳过。"
    Set filesProbe = Nothing
    On Error GoTo 0
    CountFiles = total
    Exit Function
  End If
  For Each item In filesProbe
    fileScanNodes = fileScanNodes + 1
    If fileScanNodes > DASHBOARD_FILE_SCAN_NODE_BUDGET Then
      MarkFileScanPartial "目录条目超过 " & DASHBOARD_FILE_SCAN_NODE_BUDGET & " 项，统计已截断。"
      Err.Clear
      CountFiles = total
      Exit Function
    End If
    name = ""
    name = item.Name
    If Err.Number <> 0 Then
      Err.Clear
      MarkFileScanPartial label & " 下有文件条目不可读，已跳过。"
    ElseIf LCase(name) <> ".gitkeep" Then
      total = total + 1
    End If
  Next
  If Err.Number <> 0 Then
    Err.Clear
    MarkFileScanPartial label & " 的文件列表不可读，已跳过。"
  End If
  Set filesProbe = Nothing
  Err.Clear
  Set foldersProbe = Nothing
  Set foldersProbe = folder.SubFolders
  If Err.Number <> 0 Then
    Err.Clear
    MarkFileScanPartial label & " 的子目录列表不可读，已跳过。"
    Set foldersProbe = Nothing
    On Error GoTo 0
    CountFiles = total
    Exit Function
  End If
  For Each child In foldersProbe
    fileScanNodes = fileScanNodes + 1
    If fileScanNodes > DASHBOARD_FILE_SCAN_NODE_BUDGET Then
      MarkFileScanPartial "目录条目超过 " & DASHBOARD_FILE_SCAN_NODE_BUDGET & " 项，统计已截断。"
      Err.Clear
      CountFiles = total
      Exit Function
    End If
    name = ""
    name = child.Name
    If Err.Number <> 0 Then
      Err.Clear
      MarkFileScanPartial label & " 下有子目录不可读，已跳过。"
    Else
      childPath = relativePath & "/" & name
      childCount = 0
      childCount = CountFiles(child, childPath)
      If Err.Number <> 0 Then
        Err.Clear
        MarkFileScanPartial childPath & " 不可读，已跳过。"
      Else
        total = total + childCount
      End If
    End If
  Next
  If Err.Number <> 0 Then
    Err.Clear
    MarkFileScanPartial label & " 的子目录列表不可读，已跳过。"
  End If
  Set foldersProbe = Nothing
  On Error GoTo 0
  CountFiles = total
End Function

' 返回第一个存在且可枚举的候选根；都不存在时返回空串。
' fileRootVirtual 同时带回命中的虚拟路径，供界面说明统计来源。
Sub ResolveFileRoot(ByVal fso)
  Dim candidates, index, candidate
  candidates = Array(DASHBOARD_FILE_ROOT_FALLBACK, "/file")
  fileRootPhysical = ""
  fileRootVirtual = ""
  For index = 0 To UBound(candidates)
    candidate = ""
    candidate = Server.MapPath(CStr(candidates(index)))
    If candidate <> "" Then
      If fso.FolderExists(candidate) Then
        fileRootPhysical = candidate
        fileRootVirtual = CStr(candidates(index))
        Exit Sub
      End If
    End If
  Next
End Sub

Dim usersRs, feedbackRs, centerRs, activityRs, fso, fileCount
Dim fileKnown, filePartial, fileNote, fileReason, cacheTime
Dim activityJson, tipsJson, enabledCount, disabledCount, unhealthyCount
Set usersRs = conn.Execute("SELECT COUNT(*) AS total FROM webwindows_users WHERE username<>'admin'")
Set feedbackRs = conn.Execute("SELECT COUNT(*) AS pending FROM webwindows_feedback WHERE status='pending'")
Set centerRs = conn.Execute("SELECT COALESCE(SUM(enabled=1),0) AS enabled_count," & _
  "COALESCE(SUM(enabled=0),0) AS disabled_count," & _
  "COALESCE(SUM(enabled=1 AND status='异常'),0) AS unhealthy_count FROM webwindows_datacenters")
enabledCount = CLng(centerRs("enabled_count"))
disabledCount = CLng(centerRs("disabled_count"))
unhealthyCount = CLng(centerRs("unhealthy_count"))
fileKnown = False
filePartial = False
fileCount = 0
fileNote = ""
fileReason = ""
cacheTime = Application("webwindows_admin_file_count_at")
If IsDate(cacheTime) Then
  If DateDiff("n", CDate(cacheTime), Now()) < 5 Then
    If CStr(Application("webwindows_admin_file_count_version")) = DASHBOARD_FILE_CACHE_VERSION Then
      fileCount = CLng(Application("webwindows_admin_file_count"))
      filePartial = (CStr(Application("webwindows_admin_file_count_partial")) = "True")
      fileNote = CStr(Application("webwindows_admin_file_count_note"))
      fileKnown = True
    End If
  End If
End If
If Not fileKnown Then
  Set fso = Server.CreateObject("Scripting.FileSystemObject")
  ResolveFileRoot fso
  If fileRootPhysical <> "" Then
    ResetFileScan
    On Error Resume Next
    fileCount = CountFiles(fso.GetFolder(fileRootPhysical), "")
    If Err.Number <> 0 Then
      Err.Clear
      fileKnown = True
      filePartial = True
      fileReason = "读取主节点资料目录时中断，当前数字可能偏小。"
    Else
      fileKnown = True
    End If
    Err.Clear
    On Error GoTo 0
    filePartial = filePartial Or fileScanPartial
    If filePartial And fileReason = "" Then fileReason = fileScanPartialReason
    fileNote = "主节点 " & fileRootVirtual
    Application.Lock
    Application("webwindows_admin_file_count") = fileCount
    Application("webwindows_admin_file_count_partial") = filePartial
    Application("webwindows_admin_file_count_note") = fileNote
    Application("webwindows_admin_file_count_version") = DASHBOARD_FILE_CACHE_VERSION
    Application("webwindows_admin_file_count_at") = Now()
    Application.Unlock
  Else
    fileKnown = False
    fileReason = "未找到主节点资料目录（已尝试 " & _
      DASHBOARD_FILE_ROOT_FALLBACK & " 与 /file）。"
  End If
  Set fso = Nothing
End If
Set activityRs = conn.Execute("SELECT action_name,result_name," & _
  "DATE_FORMAT(created_at,'%Y-%m-%d %H:%i') AS created_at " & _
  "FROM webwindows_admin_audit ORDER BY id DESC LIMIT 8")
activityJson = "["
Do Until activityRs.EOF
  If Len(activityJson) > 1 Then activityJson = activityJson & ","
  activityJson = activityJson & "{""action"":""" & AdminSecurityJson(activityRs("action_name")) & _
    """,""result"":""" & AdminSecurityJson(activityRs("result_name")) & _
    """,""time"":""" & AdminSecurityJson(activityRs("created_at")) & """}"
  activityRs.MoveNext
Loop
activityRs.Close
activityJson = activityJson & "]"
tipsJson = "[]"
If unhealthyCount > 0 Then
  tipsJson = "[""有 " & unhealthyCount & " 个启用中的数据中心最近检测异常，请查看数据中心页面。""]"
End If
If fileKnown And filePartial Then
  If Len(tipsJson) > 2 Then tipsJson = Left(tipsJson, Len(tipsJson) - 1) & ","
  tipsJson = tipsJson & """主节点资料统计不完整：" & AdminSecurityJson(fileReason) & """]"
End If
Dim filesJson
filesJson = "null"
If fileKnown Then filesJson = CStr(fileCount)
Response.Write "{""usersTotal"":" & CLng(usersRs("total")) & _
  ",""filesTotal"":" & filesJson & _
  ",""filesTotalKnown"":" & LCase(CStr(fileKnown)) & _
  ",""filesTotalPartial"":" & LCase(CStr(filePartial)) & _
  ",""filesTotalNote"":""" & AdminSecurityJson(fileNote) & """" & _
  ",""filesTotalReason"":""" & AdminSecurityJson(fileReason) & """" & _
  ",""feedbackPending"":" & CLng(feedbackRs("pending")) & _
  ",""datacenters"":{""enabled"":" & enabledCount & _
  ",""disabled"":" & disabledCount & ",""unhealthy"":" & unhealthyCount & "}," & _
  """recentActivities"":" & activityJson & ",""systemTips"":" & tipsJson & "}"
usersRs.Close
feedbackRs.Close
centerRs.Close
%>
