import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Fade,
  alpha,
  CircularProgress,
  Alert,
  Button,
  TextField,
  MenuItem,
  Grid,
  Card,
  CardContent,
  Chip,
  Stack,
  IconButton,
} from "@mui/material";
import PeopleIcon from "@mui/icons-material/People";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import FolderIcon from "@mui/icons-material/Folder";
import AssessmentIcon from "@mui/icons-material/Assessment";
import axios from "axios";
import { AnimatePresence } from "framer-motion";
import TeamChat from "../../components/TeamChat";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

// Components
import GlassCard from "./components/GlassCard";
import StatCards from "./components/StatCards";
import EmployeeManager from "./components/EmployeeManager";
import DepartmentManager from "./components/DepartmentManager";
import ReportManager from "./components/ReportManager";
import AttendanceManager from "./components/AttendanceManager";
import DashboardDialogs from "./components/DashboardDialogs";

// Styles & Constants
import {
  PRIMARY_BG,
  SECONDARY_BG,
  DEPARTMENTS,
  POSTS,
  normalizeDeptName,
  getDeptColor,
} from "./components/SharedStyles";

const toLocalISO = (date) => {
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const API_BASE_URL = "http://localhost:8080";

const HRDashboard = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.clear();
    navigate("/admin");
  };

  // Tab State
  const [tabValue, setTabValue] = useState(0);

  // Data State
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [reports, setReports] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dialog States
  const [openUserDialog, setOpenUserDialog] = useState(false);
  const [openDeptDialog, setOpenDeptDialog] = useState(false);
  const [openResponsibleDialog, setOpenResponsibleDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openPasswordDialog, setOpenPasswordDialog] = useState(false);

  // Selection/Editing States
  const [userToDelete, setUserToDelete] = useState(null);
  const [adminToDelete, setAdminToDelete] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [userForPassword, setUserForPassword] = useState(null);
  const [editingDept, setEditingDept] = useState(null);

  const [projectsCount, setProjectsCount] = useState(0);

  // Form States
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    department: "",
    password: "",
    active: true,
  });
  const [responsibleForm, setResponsibleForm] = useState({
    name: "",
    email: "",
    post: "",
    department: "",
    password: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    email: "",
    newPassword: "",
    accountType: "employee", // "employee" or "admin"
  });
  const [deptForm, setDeptForm] = useState({
    id: "",
    title: "",
    color: "",
    description: "",
  });
  const [headTaskForm, setHeadTaskForm] = useState({
    headId: "",
    task: "",
    priority: "Medium",
    assignedDate: toLocalISO(new Date()),
    deadline: "",
  });
  const [headTasks, setHeadTasks] = useState([]);
  const [editingHeadTask, setEditingHeadTask] = useState(null);

  // Filter & Alert States
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [reportDate, setReportDate] = useState("");
  const [reportDeptFilter, setReportDeptFilter] = useState("ALL");
  const [attendanceDate, setAttendanceDate] = useState("");
  const [attendanceDeptFilter, setAttendanceDeptFilter] = useState("ALL");

  // --- Initial Data Fetch ---
  useEffect(() => {
    const loadData = async () => {
      const token = localStorage.getItem("adminToken");
      const role = localStorage.getItem("adminRole");
      console.log(token, role);
      if (!token || role !== "hr") {
        navigate("/admin");
        return;
      }

      setLoading(true);
      await Promise.all([
        fetchUsers(),
        fetchAdmins(),
        fetchDepartments(),
        fetchReports(),
        fetchLogs(),
        fetchProjects(),
        fetchHeadTasks(),
      ]);
      setLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    if (tabValue !== 6) return;
    fetchHeadTasks();
    const intervalId = setInterval(() => {
      fetchHeadTasks();
    }, 10000);
    return () => clearInterval(intervalId);
  }, [tabValue]);

  const fetchProjects = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/projects/get_projects`);
      setProjectsCount(res.data.length);
    } catch (err) {
      console.error("Error fetching projects:", err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/admin/users`);
      setUsers(res.data);
    } catch (err) {
      console.error("Error fetching users:", err);
    }
  };

  const fetchAdmins = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/admin/get_admins`);
      setAdmins(res.data);
    } catch (err) {
      console.error("Error fetching admins:", err);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/admin/departments`);
      setDepartments(res.data);
    } catch (err) {
      console.error("Error fetching departments:", err);
    }
  };

  const fetchReports = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/admin/reports`);
      setReports(res.data);
    } catch (err) {
      console.error("Error fetching reports:", err);
    }
  };

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await axios.get(`${API_BASE_URL}/admin/employe_log`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLogs(res.data);
      console.log(res);
    } catch (err) {
      console.error("Error fetching logs:", err);
    }
  };

  const fetchHeadTasks = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/admin/hr_assigned_tasks`);
      setHeadTasks(res.data || []);
    } catch (err) {
      console.error("Error fetching head tasks:", err);
    }
  };

  // --- Handlers ---
  const handleTabChange = (e, newValue) => {
    if (newValue === 4) {
      navigate("/hr/project-progress");
      return;
    }
    setTabValue(newValue);
  };

  const handleUserDialogOpen = (user = null) => {
    setEditingUser(user);
    setUserForm(
      user
        ? { ...user }
        : { name: "", email: "", department: "", password: "", active: true }
    );
    setOpenUserDialog(true);
  };

  const handlePasswordDialogOpen = (user, type = "employee") => {
    setUserForPassword(user);
    setPasswordForm({
      email: user.email,
      newPassword: "",
      accountType: type,
    });
    setOpenPasswordDialog(true);
  };

  const handleAdminDialogOpen = (admin = null) => {
    setEditingAdmin(admin);
    setResponsibleForm(
      admin
        ? { ...admin, post: admin.role || "" }
        : { name: "", email: "", post: "", department: "", password: "" }
    );
    setOpenResponsibleDialog(true);
  };

  const handleUserSubmit = async () => {
    try {
      if (editingUser) {
        const { password, ...updateData } = userForm;
        await axios.put(`${API_BASE_URL}/admin/updateEmploye/${editingUser._id}`, updateData);
      } else {
        await axios.post(`${API_BASE_URL}/admin/employes`, userForm);
        setAlertMessage(`User ${userForm.name} added successfully`);
        setAlertOpen(true);
      }
      fetchUsers();
      setOpenUserDialog(false);
    } catch (err) {
      console.error("Error saving user:", err);
    }
  };

  const handlePasswordSubmit = async () => {
    try {
      if (passwordForm.accountType === "admin") {
        await axios.put(`${API_BASE_URL}/admin/updatePassword_admin`, passwordForm);
      } else {
        await axios.post(`${API_BASE_URL}/admin/updatePassword`, passwordForm);
      }
      setAlertMessage(`Password updated for ${passwordForm.email}`);
      setAlertOpen(true);
      setOpenPasswordDialog(false);
    } catch (err) {
      console.error("Error updating password:", err);
    }
  };

  const handleResponsibleSubmit = async () => {
    try {
      const payload = { ...responsibleForm, role: responsibleForm.post, active: true };
      delete payload.post;
      if (editingAdmin) {
        await axios.put(`${API_BASE_URL}/admin/update_admin/${editingAdmin._id}`, payload);
        setAlertMessage(`Head User ${responsibleForm.name} updated successfully`);
      } else {
        await axios.post(`${API_BASE_URL}/admin/add_admins`, payload);
        setAlertMessage(`Head User ${responsibleForm.name} added successfully`);
      }
      setAlertOpen(true);
      fetchAdmins();
      setOpenResponsibleDialog(false);
      setResponsibleForm({
        name: "",
        email: "",
        post: "",
        department: "",
        password: "",
      });
    } catch (err) {
      console.error("Error adding responsible:", err);
    }
  };

  const handleDeptSubmit = async () => {
    try {
      if (editingDept) {
        await axios.put(`${API_BASE_URL}/admin/Editdepartments/${editingDept._id}`, deptForm);
      } else {
        await axios.post(`${API_BASE_URL}/admin/addDep`, deptForm);
      }
      fetchDepartments();
      setOpenDeptDialog(false);
    } catch (err) {
      console.error("Error saving department:", err);
    }
  };


  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      await axios.delete(`${API_BASE_URL}/admin/deleteEmp/${userToDelete._id}`);
      setUsers(users.filter((u) => u._id !== userToDelete._id));
      setAlertMessage(`User deleted successfully`);
      setAlertOpen(true);
      setTimeout(() => setAlertOpen(false), 3000);
    } catch (err) {
      console.error("Error deleting user:", err);
    }
    setOpenDeleteDialog(false);
  };

  const confirmDeleteAdmin = async () => {
    if (!adminToDelete) return;
    try {
      let id = adminToDelete._id;
      await axios.delete(`${API_BASE_URL}/admin/delete_admin/${id}`);
      fetchAdmins();
      setAlertMessage(`Head User deleted successfully`);
      setAlertOpen(true);
      setTimeout(() => setAlertOpen(false), 3000);
    } catch (err) {
      console.error("Error deleting admin:", err);
    }
    setOpenDeleteDialog(false);
  };

  const handleDeleteDept = async (deptId) => {
    try {
      await axios.delete(`${API_BASE_URL}/admin/deleteDept/${deptId}`);
      fetchDepartments();
    } catch (err) {
      console.error("Error deleting dept:", err);
    }
  };

  const resetHeadTaskForm = () => {
    setHeadTaskForm({
      headId: "",
      task: "",
      priority: "Medium",
      assignedDate: toLocalISO(new Date()),
      deadline: "",
    });
    setEditingHeadTask(null);
  };

  const handleHeadTaskSubmit = async () => {
    if (!headTaskForm.headId || !headTaskForm.task || !headTaskForm.deadline) return;
    const payload = {
      headId: headTaskForm.headId,
      title: headTaskForm.task,
      priority: headTaskForm.priority,
      assignedDate: headTaskForm.assignedDate,
      deadline: headTaskForm.deadline,
    };
    try {
      if (editingHeadTask) {
        await axios.put(`${API_BASE_URL}/admin/hr_assigned_tasks/${editingHeadTask._id}`, payload);
        setAlertMessage("Head task updated successfully");
      } else {
        await axios.post(`${API_BASE_URL}/admin/hr_assigned_tasks`, payload);
        setAlertMessage("Head task created successfully");
      }
      setAlertOpen(true);
      resetHeadTaskForm();
      fetchHeadTasks();
    } catch (err) {
      console.error("Error saving head task:", err);
    }
  };

  const handleEditHeadTask = (task) => {
    setEditingHeadTask(task);
    setHeadTaskForm({
      headId: task.headId || "",
      task: task.title || task.task || "",
      priority: task.priority || "Medium",
      assignedDate: task.assignedDate ? toLocalISO(task.assignedDate) : toLocalISO(new Date()),
      deadline: task.deadline ? toLocalISO(task.deadline) : "",
    });
  };

  const handleDeleteHeadTask = async (taskId) => {
    try {
      await axios.delete(`${API_BASE_URL}/admin/hr_assigned_tasks/${taskId}`);
      setAlertMessage("Head task deleted successfully");
      setAlertOpen(true);
      fetchHeadTasks();
    } catch (err) {
      console.error("Error deleting head task:", err);
    }
  };

  // --- Stats Calculation ---
  const today = toLocalISO(new Date());
  const uniqueSubmittersToday = new Set(
    reports
      .filter((r) => {
        try {
          return toLocalISO(r.date) === today;
        } catch (e) {
          return false;
        }
      })
      .map((r) => r.author || r.userId || r.userName)
  );

  const pendingReportsCount = Math.max(0, users.length - uniqueSubmittersToday.size);

  const stats = [
    { title: "Total Employees", value: users.length, icon: PeopleIcon, color: "#fff" },
    { title: "Active Now", value: 0, icon: CheckCircleIcon, color: "#fff" },
    { title: "Departments", value: departments.length, icon: FolderIcon, color: "#fff" },
    { title: "Active Projects", value: projectsCount, icon: AssessmentIcon, color: "#fff" },
  ];

  const normalizedDepartmentOptions = Array.from(new Set(DEPARTMENTS.map(normalizeDeptName)));

  if (loading) {
    return (
      <Box sx={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PRIMARY_BG }}>
        <CircularProgress sx={{ color: "#38bdf8" }} />
      </Box>
    );
  }

  return (
    <>
      <Box
        sx={{
          minHeight: "100vh",
          background: `linear-gradient(135deg, ${PRIMARY_BG} 0%, ${SECONDARY_BG} 100%)`,
          p: { xs: 2, md: 4 },
          pb: 8,
          color: "#0f172a",
        }}
      >
        {/* Header Section */}
        <Fade in={true} timeout={800}>
          <Box sx={{ mb: 6, pl: 1, display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
            <Box>
              <Typography variant="h2" sx={{ fontWeight: 800, color: "#1f2937", fontSize: { xs: "1.8rem", md: "2.5rem" }, mb: 0.5 }}>
                HR Workspace
              </Typography>
              <Typography variant="body1" sx={{ color: "#64748b", fontWeight: 600 }}>
                Management Dashboard
              </Typography>
            </Box>

            {/* Logout Button */}
            <Box
              component="button"
              onClick={handleLogout}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                px: { xs: 2, sm: 3 },
                py: { xs: 1, sm: 1.4 },
                background: "rgba(255,255,255,0.55)",
                backdropFilter: "blur(16px)",
                border: "1.5px solid rgba(192,57,43,0.3)",
                borderRadius: "16px",
                boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
                color: "#c0392b",
                fontWeight: 800,
                fontSize: { xs: "0.78rem", sm: "0.88rem" },
                cursor: "pointer",
                letterSpacing: "0.5px",
                transition: "all 0.3s ease",
                whiteSpace: "nowrap",
                flexShrink: 0,
                mt: { xs: 0.5, sm: 0 },
                "&:hover": {
                  background: "#c0392b",
                  color: "#fff",
                  borderColor: "#c0392b",
                  transform: "translateY(-2px)",
                  boxShadow: "0 10px 28px rgba(192,57,43,0.2)",
                },
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Logout
            </Box>
          </Box>
        </Fade>

        {/* Top Stats Section */}
        <StatCards stats={stats} />

        {/* Main Feature Area */}
        <GlassCard sx={{ minHeight: "60vh", borderRadius: "32px" }}>
          {/* Navigation Tabs */}
          <Box sx={{ borderBottom: "1px solid rgba(0,0,0,0.05)", background: "rgba(255,255,255,0.4)", px: 2 }}>
            <Tabs
              value={tabValue}
              onChange={handleTabChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                "& .MuiTab-root": {
                  fontWeight: 900,
                  fontSize: "0.85rem",
                  color: "rgba(0,0,0,0.4)",
                  minHeight: 64,
                  transition: "all 0.3s ease",
                  "&.Mui-selected": { color: "#38bdf8" }
                },
                "& .MuiTabs-indicator": { height: 4, borderRadius: "2px", background: "linear-gradient(90deg, #38bdf8, #818cf8)" }
              }}
            >
              <Tab label="Employees" />
              <Tab label="Departments" />
              <Tab label="Work Reports" />
              <Tab label="Attendance" />
              <Tab label="Project Progress" />
              <Tab label="Heads" />
              <Tab label="Head Tasks" />
            </Tabs>
          </Box>

          {/* Content Area */}
          <Box sx={{ p: { xs: 2, md: 4 } }}>
            <AnimatePresence mode="wait">
              {tabValue === 0 && (
                <EmployeeManager
                  key="employees"
                  users={users}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  departmentFilter={departmentFilter}
                  setDepartmentFilter={setDepartmentFilter}
                  departmentsList={DEPARTMENTS}
                  onAddEmployee={() => handleUserDialogOpen()}
                  onAddHead={() => {
                    setResponsibleForm({
                      name: "",
                      email: "",
                      post: "",
                      department: "",
                      password: "",
                    });
                    setOpenResponsibleDialog(true);
                  }}
                  onEditUser={handleUserDialogOpen}
                  onEditPassword={(user) => handlePasswordDialogOpen(user, "employee")}
                  onDeleteUser={(user) => { setUserToDelete(user); setAdminToDelete(null); setOpenDeleteDialog(true); }}
                />
              )}
              {tabValue === 5 && (
                <EmployeeManager
                  key="responsibles"
                  users={admins}
                  isAdminView={true}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  departmentFilter={departmentFilter}
                  setDepartmentFilter={setDepartmentFilter}
                  departmentsList={POSTS}
                  onAddEmployee={() => handleUserDialogOpen()}
                  onAddHead={() => handleAdminDialogOpen()}
                  onEditUser={handleAdminDialogOpen}
                  onEditPassword={(admin) => handlePasswordDialogOpen(admin, "admin")}
                  onDeleteUser={(admin) => { setAdminToDelete(admin); setUserToDelete(null); setOpenDeleteDialog(true); }}
                />
              )}
              {tabValue === 1 && (
                <DepartmentManager
                  key="depts"
                  departments={departments}
                  onAddDepartment={() => { setEditingDept(null); setDeptForm({ id: "", title: "", color: "", description: "" }); setOpenDeptDialog(true); }}
                  onEditDepartment={(dept) => { setEditingDept(dept); setDeptForm({ ...dept }); setOpenDeptDialog(true); }}
                  onDeleteDepartment={handleDeleteDept}
                  getDeptColor={getDeptColor}
                />
              )}
              {tabValue === 2 && (
                <ReportManager
                  key="reports"
                  reports={reports}
                  reportDate={reportDate}
                  setReportDate={setReportDate}
                  reportDeptFilter={reportDeptFilter}
                  setReportDeptFilter={setReportDeptFilter}
                  normalizedDepartmentOptions={normalizedDepartmentOptions}
                  getDeptColor={getDeptColor}
                  normalizeDeptName={normalizeDeptName}
                />
              )}
              {tabValue === 3 && (
                <AttendanceManager
                  key="attendance"
                  logs={logs}
                  attendanceDate={attendanceDate}
                  setAttendanceDate={setAttendanceDate}
                  attendanceDeptFilter={attendanceDeptFilter}
                  setAttendanceDeptFilter={setAttendanceDeptFilter}
                  normalizedDepartmentOptions={normalizedDepartmentOptions}
                  getDeptColor={getDeptColor}
                  normalizeDeptName={normalizeDeptName}
                />
              )}
              {tabValue === 6 && (
                <Box key="head-tasks">
                  <Typography sx={{ fontWeight: 800, color: "#1f2937", mb: 2, fontSize: "1.1rem" }}>
                    Assign Tasks To Heads
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                      <TextField
                        select
                        fullWidth
                        label="Select Head"
                        value={headTaskForm.headId}
                        onChange={(e) => setHeadTaskForm((prev) => ({ ...prev, headId: e.target.value }))}
                        SelectProps={{
                          displayEmpty: true,
                          renderValue: (selected) => {
                            if (!selected) {
                              return <span style={{ color: "#64748b" }}>Choose head</span>;
                            }
                            const selectedAdmin = admins.find((admin) => admin._id === selected);
                            return selectedAdmin
                              ? `${selectedAdmin.name} - ${selectedAdmin.department || "No Department"}`
                              : "Choose head";
                          },
                        }}
                        sx={{
                          "& .MuiInputBase-input": { color: "#0f172a", fontSize: "0.95rem" },
                          "& .MuiInputLabel-root": { color: "#475569" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#0f172a" },
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "#ffffff",
                            minHeight: "56px",
                            "& fieldset": { borderColor: "#cbd5e1" },
                            "&:hover fieldset": { borderColor: "#94a3b8" },
                            "&.Mui-focused fieldset": { borderColor: "#38bdf8" },
                          },
                        }}
                      >
                        {admins.map((admin) => (
                          <MenuItem key={admin._id} value={admin._id}>
                            {admin.name} - {admin.department || "No Department"}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        multiline
                        minRows={2}
                        maxRows={3}
                        fullWidth
                        label="Task"
                        value={headTaskForm.task}
                        onChange={(e) => setHeadTaskForm((prev) => ({ ...prev, task: e.target.value }))}
                        sx={{
                          "& .MuiInputBase-input": { color: "#0f172a" },
                          "& .MuiInputLabel-root": { color: "#475569" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#0f172a" },
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "#ffffff",
                            "& fieldset": { borderColor: "#cbd5e1" },
                            "&:hover fieldset": { borderColor: "#94a3b8" },
                            "&.Mui-focused fieldset": { borderColor: "#38bdf8" },
                          },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        select
                        fullWidth
                        label="Priority"
                        value={headTaskForm.priority}
                        onChange={(e) => setHeadTaskForm((prev) => ({ ...prev, priority: e.target.value }))}
                        sx={{
                          "& .MuiInputBase-input": { color: "#0f172a" },
                          "& .MuiInputLabel-root": { color: "#475569" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#0f172a" },
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "#ffffff",
                            "& fieldset": { borderColor: "#cbd5e1" },
                            "&:hover fieldset": { borderColor: "#94a3b8" },
                            "&.Mui-focused fieldset": { borderColor: "#38bdf8" },
                          },
                        }}
                      >
                        <MenuItem value="Low">Low</MenuItem>
                        <MenuItem value="Medium">Medium</MenuItem>
                        <MenuItem value="High">High</MenuItem>
                      </TextField>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        type="date"
                        fullWidth
                        label="Assigned Date"
                        InputLabelProps={{ shrink: true }}
                        value={headTaskForm.assignedDate}
                        onChange={(e) => setHeadTaskForm((prev) => ({ ...prev, assignedDate: e.target.value }))}
                        sx={{
                          "& .MuiInputBase-input": { color: "#0f172a" },
                          "& .MuiInputLabel-root": { color: "#475569" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#0f172a" },
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "#ffffff",
                            "& fieldset": { borderColor: "#cbd5e1" },
                            "&:hover fieldset": { borderColor: "#94a3b8" },
                            "&.Mui-focused fieldset": { borderColor: "#38bdf8" },
                          },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        type="date"
                        fullWidth
                        label="Deadline"
                        InputLabelProps={{ shrink: true }}
                        value={headTaskForm.deadline}
                        onChange={(e) => setHeadTaskForm((prev) => ({ ...prev, deadline: e.target.value }))}
                        sx={{
                          "& .MuiInputBase-input": { color: "#0f172a" },
                          "& .MuiInputLabel-root": { color: "#475569" },
                          "& .MuiInputLabel-root.Mui-focused": { color: "#0f172a" },
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "#ffffff",
                            "& fieldset": { borderColor: "#cbd5e1" },
                            "&:hover fieldset": { borderColor: "#94a3b8" },
                            "&.Mui-focused fieldset": { borderColor: "#38bdf8" },
                          },
                        }}
                      />
                    </Grid>
                  </Grid>

                  <Stack direction="row" spacing={2} sx={{ mt: 2, mb: 3 }}>
                    <Button variant="contained" onClick={handleHeadTaskSubmit}>
                      {editingHeadTask ? "Update Task" : "Create Task"}
                    </Button>
                    {editingHeadTask && (
                      <Button variant="outlined" onClick={resetHeadTaskForm}>
                        Cancel Edit
                      </Button>
                    )}
                  </Stack>

                  <Box
                    sx={{
                      maxHeight: "48vh",
                      overflowY: "auto",
                      pr: 1,
                      "&::-webkit-scrollbar": { width: 8 },
                      "&::-webkit-scrollbar-thumb": { backgroundColor: "#cbd5e1", borderRadius: 6 },
                    }}
                  >
                    <Grid container spacing={2}>
                      {headTasks.map((task) => {
                        const selectedHead = admins.find((a) => a._id === task.headId);
                        return (
                          <Grid item xs={12} md={6} key={task._id}>
                            <Card
                              sx={{
                                borderRadius: "16px",
                                background: "#ffffff",
                                border: "1px solid rgba(148, 163, 184, 0.35)",
                                boxShadow: "0 10px 28px rgba(15, 23, 42, 0.06)",
                                transition: "all 0.25s ease",
                                "&:hover": {
                                  borderColor: "rgba(56, 189, 248, 0.45)",
                                  boxShadow: "0 14px 32px rgba(15, 23, 42, 0.1)",
                                  transform: "translateY(-2px)",
                                },
                              }}
                            >
                              <CardContent>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                  <Box>
                                    <Typography sx={{ fontWeight: 800, color: "#0f172a", mb: 0.5 }}>
                                      {task.title}
                                    </Typography>
                                    <Typography sx={{ color: "#64748b", fontSize: "0.85rem" }}>
                                      Head: {selectedHead?.name || "Unknown"} ({selectedHead?.department || "No Department"})
                                    </Typography>
                                  </Box>
                                  <Stack direction="row" spacing={1}>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleEditHeadTask(task)}
                                      sx={{ color: "#111827" }}
                                    >
                                      <EditIcon fontSize="small" />
                                    </IconButton>
                                    <IconButton size="small" color="error" onClick={() => handleDeleteHeadTask(task._id)}>
                                      <DeleteIcon fontSize="small" />
                                    </IconButton>
                                  </Stack>
                                </Box>
                                <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: "wrap", rowGap: 1 }}>
                                  <Chip
                                    label={`Priority: ${task.priority || "Medium"}`}
                                    sx={{ color: "#111827", backgroundColor: "#f8fafc", fontWeight: 600 }}
                                  />
                                  <Chip
                                    label={`Assigned: ${task.assignedDate ? toLocalISO(task.assignedDate) : "-"}`}
                                    sx={{ color: "#111827", backgroundColor: "#f8fafc", fontWeight: 600 }}
                                  />
                                  <Chip
                                    label={`Deadline: ${task.deadline ? toLocalISO(task.deadline) : "-"}`}
                                    sx={{ color: "#111827", backgroundColor: "#f8fafc", fontWeight: 600 }}
                                  />
                                  <Chip
                                    label={`Status: ${!task.status || task.status === "pending" ? "_" : task.status}`}
                                    sx={{
                                      color: "#111827",
                                      backgroundColor:
                                        !task.status || task.status === "pending"
                                          ? "#f8fafc"
                                          : task.status === "completed"
                                          ? "#dcfce7"
                                          : task.status === "in_progress"
                                            ? "#e0f2fe"
                                            : "#fff7ed",
                                      fontWeight: 700,
                                    }}
                                  />
                                </Stack>
                              </CardContent>
                            </Card>
                          </Grid>
                        );
                      })}
                    </Grid>
                  </Box>
                </Box>
              )}
            </AnimatePresence>
          </Box>
        </GlassCard>

        {/* Global Dialogs */}
        <DashboardDialogs
          openUserDialog={openUserDialog}
          handleUserDialogClose={() => setOpenUserDialog(false)}
          editingUser={editingUser}
          userForm={userForm}
          setUserForm={setUserForm}
          handleUserSubmit={handleUserSubmit}
          DEPARTMENTS={DEPARTMENTS}
          openResponsibleDialog={openResponsibleDialog}
          handleResponsibleDialogClose={() => setOpenResponsibleDialog(false)}
          responsibleForm={responsibleForm}
          setResponsibleForm={setResponsibleForm}
          handleResponsibleSubmit={handleResponsibleSubmit}
          POSTS={POSTS}
          openDeptDialog={openDeptDialog}
          handleDeptDialogClose={() => setOpenDeptDialog(false)}
          editingDept={editingDept}
          deptForm={deptForm}
          setDeptForm={setDeptForm}
          handleDeptSubmit={handleDeptSubmit}
          openDeleteDialog={openDeleteDialog}
          cancelDeleteUser={() => setOpenDeleteDialog(false)}
          userToDelete={userToDelete || adminToDelete}
          confirmDeleteUser={adminToDelete ? confirmDeleteAdmin : confirmDeleteUser}
          openPasswordDialog={openPasswordDialog}
          handlePasswordDialogClose={() => setOpenPasswordDialog(false)}
          passwordForm={passwordForm}
          setPasswordForm={setPasswordForm}
          handlePasswordSubmit={handlePasswordSubmit}
        />

        {/* Snackbar Alert */}
        {alertOpen && (
          <Alert severity="success" onClose={() => setAlertOpen(false)} sx={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, borderRadius: "12px", boxShadow: "0 8px 32px rgba(0,0,0,0.1)" }}>
            {alertMessage}
          </Alert>
        )}
      </Box>

      {/* Floating TeamChat Bubble */}
      <TeamChat />
    </>
  );
};

export default HRDashboard;