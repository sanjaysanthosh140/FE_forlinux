import axios from "axios";
import React, { useEffect, useMemo, useState } from "react";

const API_BASE_URL = "http://localhost:8080";

function Admin() {
  const authHeaders = useMemo(
    () => ({
      "Content-Type": "application/json",
    }),
    [],
  );

  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectData, setProjectData] = useState(null);
  const [error, setError] = useState("");

  const formatDueDate = (value) => {
    if (!value) return "N/A";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString("en-GB");
  };

  const normalizeTasksWithSubTasks = (taskRows = [], todoRows = [], projectId) => {
    return taskRows.map((row, index) => {
      const task = row?.employeeTasks?.tasks || {};
      const currentTaskId = task?.task_id;
      const staticSubTasks =
        row?.employeeTasks?.todolist || task?.todolist || task?.subTasks || [];

      const matchedTodo = Array.isArray(todoRows)
        ? todoRows.find(
            (todo) => todo?.task_id === currentTaskId && todo?.project_id === projectId,
          )
        : null;

      const fetchedSubTasks = Array.isArray(matchedTodo?.user_subTaks)
        ? matchedTodo.user_subTaks.map((st) => ({
            todo_id: st.todo_id,
            title: st.title,
            status: st.status || "pending",
            createdAt: st.createdAt,
          }))
        : [];

      const finalSubTasks = matchedTodo ? fetchedSubTasks : staticSubTasks;
      return {
        ...task,
        headName: row?.headName || "Not assigned",
        _id:
          matchedTodo?._id ||
          row?.employeeTasks?._id ||
          row?._id ||
          `admin-task-${index}-${Date.now()}`,
        task_id: currentTaskId || `task-${index}`,
        subTasks: finalSubTasks,
      };
    });
  };

  const calculatedProgress = useMemo(() => {
    const todos = projectData?.todos || [];
    if (todos.length === 0) return 0;
    const weightedDone = todos.reduce((acc, todo) => {
      if (todo.status === "completed") return acc + 1;
      if (todo.subTasks?.length > 0) {
        const doneSubtasks = todo.subTasks.filter(
          (sub) => sub.status === "completed",
        ).length;
        return acc + doneSubtasks / todo.subTasks.length;
      }
      return acc;
    }, 0);
    return Math.round((weightedDone / todos.length) * 100);
  }, [projectData]);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await axios.get(`${API_BASE_URL}/admin/users`, {
          headers: authHeaders,
        });
        console.log(res.data);
        const list = Array.isArray(res.data) ? res.data : [];
        setEmployees(list);
        if (list.length > 0) setSelectedEmployeeId(list[0]._id);
      } catch (err) {
        console.error(err);
        setError("Failed to fetch employees");
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, [authHeaders]);

  useEffect(() => {
    const fetchEmployeeProjects = async () => {
      if (!selectedEmployeeId) return;
      try {
        setLoading(true);
        setError("");
        const projectRes = await axios.get(`${API_BASE_URL}/employee_included_proj`, {
          headers: authHeaders,
          params: { empId: selectedEmployeeId },
        });
        const list = Array.isArray(projectRes.data) ? projectRes.data : [];
        setProjects(list);
        if (list.length > 0) {
          setSelectedProjectId((prev) =>
            prev && list.some((proj) => proj._id === prev) ? prev : list[0]._id,
          );
        } else {
          setSelectedProjectId("");
          setProjectData(null);
        }
      } catch (err) {
        console.error(err);
        setError("Failed to fetch selected employee projects");
      } finally {
        setLoading(false);
      }
    };
    fetchEmployeeProjects();
  }, [selectedEmployeeId, authHeaders]);

  useEffect(() => {
    const fetchProjectTasks = async () => {
      if (!selectedEmployeeId || !selectedProjectId) return;
      try {
        setLoading(true);
        setError("");
        const [taskRes, todoRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/emp_proj-tasks/${selectedProjectId}`, {
            headers: authHeaders,
            params: { empId: selectedEmployeeId },
          }),
          axios.get(`${API_BASE_URL}/achive_created_todo_list`, {
            headers: authHeaders,
            params: { empId: selectedEmployeeId },
          }),
        ]);
        const selectedProject = projects.find((p) => p._id === selectedProjectId) || null;
        if (!selectedProject) {
          setProjectData(null);
          return;
        }
        console.log(taskRes.data);
        const normalizedTodos = normalizeTasksWithSubTasks(
          taskRes.data,
          todoRes.data,
          selectedProjectId,
        );
        setProjectData({ ...selectedProject, todos: normalizedTodos });
      } catch (err) {
        console.error(err);
        setError("Failed to fetch project tasks/subtasks");
      } finally {
        setLoading(false);
      }
    };
    fetchProjectTasks();
  }, [selectedEmployeeId, selectedProjectId, authHeaders, projects]);

  const selectedEmployee =
    employees.find((employee) => employee._id === selectedEmployeeId) || null;

  const totalTasks = projectData?.todos?.length || 0;
  const completedTasks =
    projectData?.todos?.filter((task) => {
      const taskStatus = (task?.status || "").toString().toLowerCase();
      if (taskStatus === "completed" || taskStatus === "done") return true;
      const subtasks = Array.isArray(task?.subTasks) ? task.subTasks : [];
      if (subtasks.length === 0) return false;
      return subtasks.every(
        (sub) => (sub?.status || "").toString().toLowerCase() === "completed",
      );
    }).length || 0;
  const totalSubTasks =
    projectData?.todos?.reduce(
      (count, task) => count + (Array.isArray(task.subTasks) ? task.subTasks.length : 0),
      0,
    ) || 0;
  const completedSubTasks =
    projectData?.todos?.reduce(
      (count, task) =>
        count +
        (Array.isArray(task.subTasks)
          ? task.subTasks.filter((sub) => sub.status === "completed").length
          : 0),
      0,
    ) || 0;

  return (
    <div style={{ background: "#f7f9fc", minHeight: "100vh", padding: "20px" }}>
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          padding: "20px",
        }}
      >
        <h2 style={{ margin: "0 0 10px 0", color: "#0f172a" }}>
          Admin Employee Work Dashboard
        </h2>
        <p style={{ margin: "0 0 16px 0", color: "#64748b" }}>
          Select an employee, view included projects, then inspect assigned tasks and
          completed subtasks.
        </p>

        {error ? (
          <div
            style={{
              marginBottom: "12px",
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#b91c1c",
              padding: "10px 12px",
              borderRadius: "10px",
            }}
          >
            {error}
          </div>
        ) : null}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "12px",
            }}
          >
            <label htmlFor="employee-select" style={{ display: "block", fontWeight: 700 }}>
              Employees
            </label>
            <select
              id="employee-select"
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              style={{
                marginTop: "8px",
                width: "100%",
                height: "38px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                padding: "0 10px",
              }}
            >
              {employees.map((employee) => (
                <option key={employee._id} value={employee._id}>
                  {employee.name || employee.email || employee._id}
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "12px",
            }}
          >
            <label htmlFor="project-select" style={{ display: "block", fontWeight: 700 }}>
              Included Projects
            </label>
            <select
              id="project-select"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              style={{
                marginTop: "8px",
                width: "100%",
                height: "38px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                padding: "0 10px",
              }}
            >
              {projects.map((project) => (
                <option key={project._id} value={project._id}>
                  {project.title || "Untitled Project"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            marginTop: "14px",
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(120px, 1fr))",
            gap: "10px",
          }}
        >
          <StatCard title="Employee" value={selectedEmployee?.name || "-"} />
          <StatCard title="Assigned Tasks" value={totalTasks} />
          <StatCard title="Completed Tasks" value={completedTasks} />
          <StatCard title="Subtasks Done" value={`${completedSubTasks}/${totalSubTasks}`} />
        </div>

        <div
          style={{
            marginTop: "14px",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "8px",
            }}
          >
            <strong>Overall Progress</strong>
            <span style={{ color: "#1d4ed8", fontWeight: 700 }}>{calculatedProgress}%</span>
          </div>
          <div
            style={{
              height: "10px",
              background: "#e2e8f0",
              borderRadius: "999px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${calculatedProgress}%`,
                background: "linear-gradient(90deg,#1e3a8a,#2563eb)",
                height: "100%",
              }}
            />
          </div>
        </div>

        <div style={{ marginTop: "16px" }}>
          <h3 style={{ marginBottom: "10px" }}>Tasks and Subtasks</h3>
          {loading ? <p style={{ color: "#64748b" }}>Loading data...</p> : null}
          {!loading && (!projectData || totalTasks === 0) ? (
            <p style={{ color: "#64748b" }}>No tasks found for this employee/project.</p>
          ) : null}
          {!loading &&
            projectData?.todos?.map((task) => {
              const subtasks = Array.isArray(task.subTasks) ? task.subTasks : [];
              const doneSubtasks = subtasks.filter(
                (sub) => sub.status === "completed",
              ).length;
              const taskDueDate = task.duedate || task.dueDate;
              return (
                <div
                  key={task._id}
                  style={{
                    marginBottom: "10px",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    background: "#ffffff",
                    padding: "12px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "10px",
                    }}
                  >
                    <strong style={{ color: "#0f172a", fontSize: "18px", lineHeight: 1.3 }}>
                      {task.title || "Task"}
                    </strong>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ color: "#475569", fontSize: "13px", display: "block" }}>
                        {task.status || "pending"} | Subtasks: {doneSubtasks}/{subtasks.length}
                      </span>
                      <span
                        style={{
                          marginTop: "4px",
                          color: "#2563eb",
                          fontSize: "13px",
                          fontWeight: 600,
                          display: "block",
                        }}
                      >
                        Due: {formatDueDate(taskDueDate)}
                      </span>
                    </div>
                  </div>
                  <p style={{ margin: "6px 0 0 0", color: "#1e3a8a", fontSize: "13px" }}>
                    Assigned by: {task.headName || "Not assigned"}
                  </p>

                  {subtasks.length > 0 ? (
                    <ul style={{ margin: "10px 0 0 16px", padding: 0 }}>
                      {subtasks.map((sub) => (
                        <li
                          key={sub.todo_id}
                          style={{
                            marginBottom: "6px",
                            color: sub.status === "completed" ? "#16a34a" : "#334155",
                          }}
                        >
                          {sub.title} ({sub.status || "pending"})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ marginTop: "10px", color: "#64748b" }}>
                      No subtasks available.
                    </p>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: "10px",
        padding: "10px",
        background: "#ffffff",
      }}
    >
      <div style={{ fontSize: "12px", color: "#64748b" }}>{title}</div>
      <div
        style={{
          fontSize: "16px",
          fontWeight: 800,
          color: "#0f172a",
          marginTop: "4px",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </div>
    </div>
  );
}

export default Admin;
