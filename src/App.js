import React, { useState, useEffect, useMemo } from "react";
import { GraduationCap, BookOpen, Clock, Users, User, Trash2, Edit, CheckCircle, XCircle } from "lucide-react";

// --- 1. MOCK DATA / UTILS ---

// Utility function to format dates nicely
const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

// Utility function to determine status badge color
const getStatusColor = (status) => {
    switch(status) {
        case "submitted": return "bg-green-100 text-green-800 border-green-300";
        case "in_progress": return "bg-yellow-100 text-yellow-800 border-yellow-300";
        case "overdue": return "bg-red-100 text-red-800 border-red-300";
        default: return "bg-gray-100 text-gray-700 border-gray-300";
    }
}

// Mock Course List (shared by Admin and Student views)
const MOCK_COURSES = [
    { id: "CS101", title: "Introduction to Computer Science", professorId: "admin1" },
    { id: "MATH201", title: "Calculus II", professorId: "admin2" },
    { id: "ENG300", title: "Technical Writing", professorId: "admin1" },
];

// Checks if a student is the defined leader for an assignment group
// Groups data structure: { [assignmentId]: { groupId: [studentId1 (leader), studentId2], ... } }
const isGroupLeader = (assignmentId, studentId, groups) => {
    const assignmentGroups = groups[assignmentId];
    if (!assignmentGroups) return false;
    for (const groupId in assignmentGroups) {
        if (assignmentGroups[groupId][0] === studentId) return true; // Leader is the first ID
    }
    return false;
}

// Finds the group and leader for a given student
const getStudentGroup = (assignmentId, studentId, groups) => {
    const assignmentGroups = groups[assignmentId];
    if (!assignmentGroups) return null;
    for (const groupId in assignmentGroups) {
        if (assignmentGroups[groupId].includes(studentId)) {
            return { groupId, leaderId: assignmentGroups[groupId][0] };
        }
    }
    return null;
}

// Checks if the group leader has submitted the assignment
const isGroupAcknowledged = (assignmentId, studentId, assignments, groups) => {
    const assignment = assignments.find(a => a.id === assignmentId);
    if (!assignment) return false;

    const groupInfo = getStudentGroup(assignmentId, studentId, groups);
    if (!groupInfo) return false;

    // Check if the group leader's submission is recorded
    return Boolean(assignment.submissions?.[groupInfo.leaderId]?.submitted);
}


// --- 2. BASE UI COMPONENTS ---

// Generic status badge
function StatusBadge({ status }) {
  const map = { not_started: "Not Started", in_progress: "In Progress", submitted: "Submitted", overdue: "Overdue" };
  const item = map[status] || map.not_started;
  const cls = getStatusColor(status);
  return <div className={`px-3 py-1 rounded-full text-xs font-medium ${cls} border`}>{item}</div>;
}

// Generic modal wrapper
function Modal({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl p-6 shadow-2xl w-full max-w-4xl transition-all transform scale-100 duration-300" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

// Generic statistics card
function StatCard({ title, value, icon: Icon, accent = "blue" }) {
  const colorMap = {
    blue: "text-blue-600 bg-blue-50",
    green: "text-green-600 bg-green-50",
    yellow: "text-yellow-600 bg-yellow-50",
    red: "text-red-600 bg-red-50",
  };
  const color = colorMap[accent] || colorMap.blue;
  return (
    <div className="bg-white rounded-2xl p-4 shadow-md flex items-center gap-4 border border-gray-100 hover:shadow-lg transition">
      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${color}`}>
        <Icon size={24} />
      </div>
      <div>
        <div className="text-sm text-gray-500">{title}</div>
        <div className="text-2xl font-bold text-gray-800">{value}</div>
      </div>
    </div>
  );
}


// --- 3. AUTHENTICATION COMPONENTS ---

function LoginForm({ onLogin, onSwitch }) {
    const [form, setForm] = useState({ collegeId: "", password: "" });
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.collegeId || !form.password) {
            // Using a simple alert for login form, as modal usage is complicated here.
            window.alert("Please enter College ID and Password.");
            return;
        }
        onLogin(form);
    };

    return (
        <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md border-t-4 border-green-500">
            {/* Login form UI */}
            <div className="flex flex-col items-center mb-6">
                <GraduationCap size={40} className="text-green-600 mb-2" />
                <h2 className="text-3xl font-extrabold text-gray-800">Assignment Dashboard</h2>
            </div>
            <form onSubmit={handleSubmit} className="space-y-5">
                <input
                    type="text"
                    placeholder="College ID (e.g., student1 or admin1)"
                    className="w-full border border-gray-300 p-3 rounded-xl focus:ring-green-500 focus:border-green-500 transition"
                    onChange={(e) => setForm({ ...form, collegeId: e.target.value })}
                />
                <input
                    type="password"
                    placeholder="Password"
                    className="w-full border border-gray-300 p-3 rounded-xl focus:ring-green-500 focus:border-green-500 transition"
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                    type="submit"
                    className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition duration-300"
                >
                    Login
                </button>
            </form>
            <p className="text-center mt-5 text-sm text-gray-600">
                Don't have an account? <button className="text-blue-600 font-medium hover:text-blue-700" onClick={onSwitch}>Register</button>
            </p>
        </div>
    );
}


function RegisterForm({ onRegister, onBack, role }) {
    const [form, setForm] = useState({ name: "", collegeId: "", password: "" });
    const isStudent = role === "student";
    const color = isStudent ? "blue" : "green";

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.name || !form.collegeId || !form.password) {
            window.alert("Please fill all fields");
            return;
        }
        onRegister({ ...form, role });
    };
    return (
        <div className={`bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md border-t-4 border-${color}-500`}>
            {/* Registration form UI */}
            <div className="flex flex-col items-center mb-6">
                <h2 className={`text-2xl font-bold text-${color}-600 mb-2`}>{isStudent ? "Student Registration" : "Admin Registration"}</h2>
                <p className="text-sm text-gray-500">Create your new account</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input type="text" placeholder="Full Name" className="w-full border p-3 rounded-xl" onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input type="text" placeholder="College ID" className="w-full border p-3 rounded-xl" onChange={(e) => setForm({ ...form, collegeId: e.target.value })} />
                <input type="password" placeholder="Password" className="w-full border p-3 rounded-xl" onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="submit" className={`w-full bg-${color}-600 text-white py-3 rounded-xl font-semibold hover:bg-${color}-700 transition`}>
                    Register as {isStudent ? "Student" : "Admin"}
                </button>
            </form>
            <p className="text-center mt-5 text-sm">
                <button className="text-gray-600 underline hover:text-gray-800 transition" onClick={onBack}>⬅ Select Role</button>
            </p>
        </div>
    );
}


// --- 4. PROFESSOR DASHBOARD COMPONENTS (INCLUDING GROUP MANAGEMENT) ---

function GroupManagerModal({ assignment, students, groups, onCreateGroup, onRemoveGroup, onClose }) {
    const currentAssignmentGroups = groups[assignment.id] || {};
    const [selectedGroup, setSelectedGroup] = useState(null); // Used for editing existing group
    const [newGroupName, setNewGroupName] = useState("");
    const [selectedStudents, setSelectedStudents] = useState([]);
    
    // Students currently assigned to ANY group for this assignment
    const assignedStudentIds = useMemo(() => {
        return Object.values(currentAssignmentGroups).flat();
    }, [currentAssignmentGroups]);

    // Students not yet assigned to any group
    const unassignedStudents = useMemo(() => {
        return students.filter(s => !assignedStudentIds.includes(s.collegeId));
    }, [students, assignedStudentIds]);

    // Students available for selection (unassigned + those in the group being edited)
    const availableStudents = useMemo(() => {
        if (selectedGroup) {
            // Include students from the group being edited
            const editingGroupMembers = currentAssignmentGroups[selectedGroup.id] || [];
            return students.filter(s => !assignedStudentIds.includes(s.collegeId) || editingGroupMembers.includes(s.collegeId));
        }
        // When creating a new group, only unassigned students are available
        return unassignedStudents;
    }, [students, assignedStudentIds, unassignedStudents, selectedGroup, currentAssignmentGroups]);

    // Handle initial load for editing
    useEffect(() => {
        if (selectedGroup) {
            setNewGroupName(selectedGroup.id);
            setSelectedStudents(currentAssignmentGroups[selectedGroup.id] || []);
        } else {
            setNewGroupName('');
            setSelectedStudents([]);
        }
    }, [selectedGroup, currentAssignmentGroups]);


    const handleStudentToggle = (studentId) => {
        setSelectedStudents(prev => {
            if (prev.includes(studentId)) {
                return prev.filter(id => id !== studentId);
            }
            return [...prev, studentId];
        });
    };

    const handleSaveGroup = (e) => {
        e.preventDefault();
        if (!newGroupName.trim() || selectedStudents.length === 0) {
            window.alert("Group name and at least one student are required.");
            return;
        }
        
        // Prevent creating a new group with a name that already exists (only possible if not editing)
        if (!selectedGroup && currentAssignmentGroups[newGroupName.trim()]) {
             window.alert(`A group named "${newGroupName.trim()}" already exists for this assignment.`);
             return;
        }

        onCreateGroup(assignment.id, newGroupName.trim(), selectedStudents);
        setSelectedGroup(null);
        setNewGroupName('');
        setSelectedStudents([]);
    };

    const handleEditGroup = (groupId) => {
        setSelectedGroup({ id: groupId });
    }

    const handleRemove = (groupId) => {
        if (window.confirm(`Are you sure you want to delete group ${groupId}? This cannot be undone.`)) {
            onRemoveGroup(assignment.id, groupId);
        }
    }

    return (
        <Modal onClose={onClose}>
            <div className="flex flex-col h-[70vh]">
                <h3 className="text-2xl font-bold mb-4 flex justify-between items-center border-b pb-2">
                    Manage Groups: <span className="text-blue-600 truncate">{assignment.title}</span>
                </h3>
                <p className="text-sm text-gray-500 mb-4">Total Students: {students.length} | Unassigned: <span className="font-semibold text-red-600">{unassignedStudents.length}</span></p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-grow overflow-hidden">
                    {/* Existing Groups List */}
                    <div className="border p-3 rounded-xl overflow-y-auto bg-gray-50 flex flex-col">
                        <h4 className="font-semibold text-lg mb-2 text-gray-700">Existing Groups</h4>
                        <div className="flex-grow overflow-y-auto pr-2">
                        {Object.keys(currentAssignmentGroups).length === 0 ? (
                            <p className="text-gray-500 text-sm italic">No groups defined yet.</p>
                        ) : (
                            Object.keys(currentAssignmentGroups).map(groupId => {
                                const members = currentAssignmentGroups[groupId];
                                const leader = students.find(s => s.collegeId === members[0])?.name || members[0];

                                return (
                                    <div key={groupId} className={`p-3 rounded-lg border mb-2 transition ${selectedGroup?.id === groupId ? 'bg-blue-100 border-blue-400' : 'bg-white hover:bg-gray-100'}`}>
                                        <div className="font-medium text-gray-800 flex justify-between items-center">
                                            {groupId}
                                            <span className="text-sm text-gray-600">({members.length} members)</span>
                                        </div>
                                        <p className="text-xs text-gray-500 italic">Leader: {leader}</p>
                                        <div className="mt-2 flex gap-3 text-sm">
                                            <button onClick={() => handleEditGroup(groupId)} className="text-blue-600 hover:underline">Edit</button>
                                            <button onClick={() => handleRemove(groupId)} className="text-red-600 hover:underline">Delete</button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                        </div>
                    </div>

                    {/* Group Creation/Editing Form */}
                    <div className="border p-3 rounded-xl flex flex-col bg-white shadow-inner overflow-hidden">
                        <h4 className="font-semibold text-lg mb-2 text-gray-700">{selectedGroup ? `Editing Group: ${selectedGroup.id}` : 'Create New Group'}</h4>
                        <form onSubmit={handleSaveGroup} className="space-y-3 flex flex-col flex-grow overflow-hidden">
                            <input
                                type="text"
                                placeholder="Group Name (e.g., Team Alpha)"
                                value={newGroupName}
                                onChange={(e) => setNewGroupName(e.target.value)}
                                disabled={selectedGroup} // Cannot rename existing group ID
                                className="border p-2 rounded-lg text-sm disabled:bg-gray-100"
                            />

                            <div className="border rounded-lg p-3 flex-grow overflow-y-auto max-h-[calc(100%-100px)]">
                                <h5 className="font-medium text-sm mb-2 text-gray-700">
                                    Select Members ({selectedStudents.length} selected):
                                </h5>
                                <p className="text-xs text-gray-400 mb-2">First student selected will be the **Group Leader**.</p>
                                {availableStudents.length === 0 && <p className="text-sm text-gray-500 italic">No available students to add.</p>}
                                {availableStudents.map(s => (
                                    <label key={s.collegeId} className="flex items-center gap-2 text-sm py-1 cursor-pointer hover:bg-gray-50 rounded px-1">
                                        <input
                                            type="checkbox"
                                            checked={selectedStudents.includes(s.collegeId)}
                                            onChange={() => handleStudentToggle(s.collegeId)}
                                        />
                                        <span className="font-medium">{s.name}</span> <span className="text-gray-500 text-xs">({s.collegeId})</span>
                                        {selectedStudents[0] === s.collegeId && <span className="text-xs text-blue-500 font-bold ml-1">(Leader)</span>}
                                        {assignedStudentIds.includes(s.collegeId) && !selectedStudents.includes(s.collegeId) && <span className="text-xs text-red-500 ml-1">(Assigned)</span>}
                                    </label>
                                ))}
                            </div>

                            <div className="pt-2 border-t mt-auto flex flex-col gap-2">
                                <button type="submit" className={`py-2 rounded-xl text-white font-semibold transition ${selectedGroup ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-600 hover:bg-green-700'}`}>
                                    {selectedGroup ? 'Update Group' : 'Save New Group'}
                                </button>
                                {selectedGroup && (
                                    <button type="button" onClick={() => setSelectedGroup(null)} className="py-2 rounded-xl text-gray-600 font-semibold bg-gray-200 hover:bg-gray-300 transition">
                                        Clear Edit/Create New
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </Modal>
    );
}

// Professor Flow: Assignment Management Page (Updated to handle Group Management)
function AdminAssignmentManagement({ user, course, assignments, onBack, onCreateAssignment, onDeleteAssignment, onUpdateAssignment, users, groups, onCreateGroup, onRemoveGroup }) {
    const students = useMemo(() => (users || []).filter((u) => u.role === "student"), [users]);
    const [form, setForm] = useState({ title: "", dueDate: "", driveLink: "", description: "", submissionType: "individual", assignMode: "selected", selectedStudents: [], excludeStudents: [] });
    const [isCreating, setIsCreating] = useState(false);
    
    // New state for modal visibility and the assignment being managed
    const [showGroupManager, setShowGroupManager] = useState(false);
    const [assignmentToManage, setAssignmentToManage] = useState(null); 

    const studentCount = students.length;

    // Calculates assignment completion percentage
    const completionPercent = (assignment) => {
        const assigned = assignment.assignedTo || [];
        if (assigned.length === 0) return 0;
        const done = assigned.reduce((acc, sid) => acc + (assignment.submissions?.[sid]?.submitted ? 1 : 0), 0);
        return Math.round((done / assigned.length) * 100);
    };

    // Handler for selecting students in the creation form
    const handleStudentSelect = (id) => {
        setForm((p) => {
            const exists = p.selectedStudents.includes(id);
            return { ...p, selectedStudents: exists ? p.selectedStudents.filter((s) => s !== id) : [...p.selectedStudents, id] };
        });
    };

    // Submits the new assignment data
    const submitCreate = (e) => {
        e.preventDefault();
        if (!form.title || !form.dueDate || !form.driveLink) { window.alert("Please fill required fields."); return; }
        if (form.assignMode === "selected" && form.selectedStudents.length === 0) { window.alert("Please select at least one student or choose a different assign mode."); return; }

        onCreateAssignment({ ...form, courseId: course.id });
        setForm({ title: "", dueDate: "", driveLink: "", description: "", submissionType: "individual", assignMode: "selected", selectedStudents: [], excludeStudents: [] });
        setIsCreating(false);
    };

    return (
        <div className="space-y-6 p-6">
            <button onClick={onBack} className="text-blue-600 hover:text-blue-700 font-medium flex items-center mb-4 transition">
                <span className="mr-2">⬅</span> Back to Courses
            </button>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">{course.title} Assignments</h1>
                    <p className="text-sm text-gray-500">{course.id}</p>
                </div>
                <button onClick={() => setIsCreating(!isCreating)} className={`px-4 py-2 rounded-xl text-white font-semibold transition ${isCreating ? 'bg-red-500 hover:bg-red-600' : 'bg-green-600 hover:bg-green-700'}`}>
                    {isCreating ? 'Cancel Creation' : '+ Create New Assignment'}
                </button>
            </div>
            
            <div className="bg-blue-100 text-blue-800 p-3 rounded-xl font-medium text-sm border border-blue-200 flex items-center">
                 <Users size={18} className="mr-2" />
                 Total Registered Students: <strong className="ml-1">{studentCount}</strong>
            </div>

            {isCreating && (
                <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100">
                    <h2 className="text-xl font-semibold mb-4 border-b pb-2">New Assignment Details</h2>
                    <form onSubmit={submitCreate} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="Assignment Title *" className="border p-3 rounded-xl" />
                            <input value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} type="date" className="border p-3 rounded-xl" />
                            <input value={form.driveLink} onChange={(e) => setForm((p) => ({ ...p, driveLink: e.target.value }))} placeholder="Submission Link (OneDrive/Drive) *" className="border p-3 rounded-xl md:col-span-2" />
                            <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Description (optional)" className="border p-3 rounded-xl md:col-span-2 min-h-[80px]" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                            <div className="space-y-2">
                                <div className="text-sm font-medium">Submission Type</div>
                                <label className="flex items-center gap-2"><input type="radio" name="submissionType" checked={form.submissionType === "individual"} onChange={() => setForm((p) => ({ ...p, submissionType: "individual" }))} /> <User size={16} /> <span className="text-sm">Individual</span></label>
                                <label className="flex items-center gap-2"><input type="radio" name="submissionType" checked={form.submissionType === "group"} onChange={() => setForm((p) => ({ ...p, submissionType: "group" }))} /> <Users size={16} /> <span className="text-sm">Group</span></label>
                            </div>

                            <div className="space-y-2">
                                <div className="text-sm font-medium">Assignment Mode</div>
                                <label className="flex items-center gap-2"><input type="radio" name="mode" checked={form.assignMode === "selected"} onChange={() => setForm((p) => ({ ...p, assignMode: "selected" }))} /> <span className="text-sm">Selected students only</span></label>
                                <label className="flex items-center gap-2"><input type="radio" name="mode" checked={form.assignMode === "all"} onChange={() => setForm((p) => ({ ...p, assignMode: "all" }))} /> <span className="text-sm">All students</span></label>
                            </div>
                        </div>

                        {(form.assignMode === "selected") && (
                            <div className="border rounded-xl p-3 max-h-40 overflow-y-auto bg-gray-50">
                                <div className="text-sm font-medium mb-2 text-gray-700">Select students to assign:</div>
                                {students.map((s) => (
                                    <label key={s.collegeId} className="flex items-center gap-2 text-sm py-1 cursor-pointer hover:bg-white rounded px-1">
                                        <input type="checkbox" checked={form.selectedStudents.includes(s.collegeId)} onChange={() => handleStudentSelect(s.collegeId)} />
                                        <span className="font-medium text-gray-800">{s.name}</span> <span className="text-gray-500 text-xs">({s.collegeId})</span>
                                    </label>
                                ))}
                            </div>
                        )}
                        <div className="flex justify-end"><button type="submit" className="bg-blue-600 text-white px-5 py-2 rounded-xl font-semibold hover:bg-blue-700 transition">Create Assignment</button></div>
                    </form>
                </div>
            )}

            {/* Existing Assignments List */}
            <h2 className="text-2xl font-semibold border-b pb-2">Assignments ({assignments.length})</h2>
            <div className="space-y-4">
                {assignments.length === 0 && <div className="bg-white p-8 rounded-2xl shadow text-center text-gray-500 border border-gray-200">No assignments created yet for this course.</div>}
                {assignments.map((a) => (
                    <div key={a.id} className="bg-white p-5 rounded-2xl shadow-md border-l-4 border-blue-500">
                        <div className="flex items-start justify-between">
                            <div>
                                <h3 className="text-xl font-semibold">{a.title}</h3>
                                <div className="text-sm text-gray-500 flex items-center mt-1">
                                    <Clock size={14} className="mr-1" /> Due: {formatDate(a.dueDate)}
                                    <span className="ml-4 flex items-center">
                                        {a.submissionType === 'group' ? <Users size={14} className="mr-1" /> : <User size={14} className="mr-1" />}
                                        {a.submissionType === 'group' ? 'Group Submission' : 'Individual Submission'}
                                    </span>
                                </div>
                                <p className="text-gray-600 text-sm mt-3">{a.description}</p>
                            </div>
                            <div className="text-right">
                                <div className="text-sm text-gray-500">Completion</div>
                                <div className="text-2xl font-bold text-blue-600">{completionPercent(a)}%</div>
                            </div>
                        </div>

                        {/* Actions and Assignment Stats */}
                        <div className="mt-4 flex items-center justify-between border-t pt-4">
                            <div className="flex items-center gap-4">
                                <a className="text-blue-600 hover:text-blue-700 text-sm font-medium transition" href={a.driveLink} target="_blank" rel="noreferrer">
                                    <BookOpen size={16} className="inline mr-1" /> Open Link
                                </a>
                                <div className="text-sm text-gray-600">
                                    <span className="font-medium">{a.assignedTo.length}</span> Assigned
                                </div>
                            </div>

                            <div className="flex gap-3">
                                {/* NEW: Manage Groups Button for group assignments */}
                                {a.submissionType === 'group' && (
                                    <button 
                                        onClick={() => { setAssignmentToManage(a); setShowGroupManager(true); }} 
                                        className="bg-purple-100 text-purple-600 hover:bg-purple-200 text-sm px-3 py-1 rounded-full font-medium transition"
                                    >
                                        <Users size={16} className="inline mr-1" /> Manage Groups
                                    </button>
                                )}
                                <button onClick={() => { if (window.confirm(`Are you sure you want to delete assignment: ${a.title}?`)) onDeleteAssignment(a.id); }} className="text-red-600 hover:text-red-800 text-sm p-2 rounded-full hover:bg-red-50 transition">
                                    <Trash2 size={16} />
                                </button>
                                <button onClick={() => { const updatedTitle = window.prompt("Edit title", a.title); if (updatedTitle !== null) onUpdateAssignment({ ...a, id: a.id, title: updatedTitle }); }} className="text-gray-600 hover:text-gray-800 text-sm p-2 rounded-full hover:bg-gray-100 transition">
                                    <Edit size={16} />
                                </button>
                            </div>
                        </div>

                        {/* Basic Analytics - Progress Bar/Submissions */}
                        <div className="mt-4 pt-4 border-t">
                             <div className="w-full bg-gray-200 rounded-full h-2.5">
                                 <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${completionPercent(a)}%` }}></div>
                             </div>
                             <p className="text-xs text-gray-500 mt-1">{a.assignedTo.length - (a.assignedTo || []).filter(sid => a.submissions?.[sid]?.submitted).length} remaining to submit.</p>
                        </div>
                    </div>
                ))}
            </div>
            
            {/* NEW: Render Group Manager Modal */}
            {showGroupManager && assignmentToManage && (
                <GroupManagerModal
                    assignment={assignmentToManage}
                    students={students}
                    groups={groups}
                    onCreateGroup={onCreateGroup}
                    onRemoveGroup={onRemoveGroup}
                    onClose={() => { setShowGroupManager(false); setAssignmentToManage(null); }}
                />
            )}
        </div>
    );
}

// Professor Flow: Select Course -> Assignments Page
function ProfessorCourseDashboard({ user, assignments, onCreateAssignment, onDeleteAssignment, onUpdateAssignment, users, groups, onCreateGroup, onRemoveGroup }) {
    const myCourses = useMemo(() => MOCK_COURSES.filter(c => c.professorId === user.collegeId), [user.collegeId]);
    const [selectedCourse, setSelectedCourse] = useState(null);

    if (selectedCourse) {
        return (
            <AdminAssignmentManagement
                user={user}
                course={selectedCourse}
                assignments={assignments.filter(a => a.courseId === selectedCourse.id)}
                onBack={() => setSelectedCourse(null)}
                onDeleteAssignment={onDeleteAssignment}
                onUpdateAssignment={onUpdateAssignment}
                onCreateAssignment={onCreateAssignment}
                users={users}
                // NEW: Pass group props
                groups={groups}
                onCreateGroup={onCreateGroup}
                onRemoveGroup={onRemoveGroup}
            />
        );
    }

    return (
        <div className="space-y-6 p-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-6">Courses Taught</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myCourses.length === 0 ? (
                    <div className="md:col-span-3 bg-white p-8 rounded-2xl shadow text-center text-gray-500 border border-gray-200">
                        <BookOpen size={24} className="mx-auto mb-2" />
                        No courses assigned to you.
                    </div>
                ) : (
                    myCourses.map(course => (
                        <div
                            key={course.id}
                            onClick={() => setSelectedCourse(course)}
                            className="bg-white p-6 rounded-2xl shadow-lg border-t-4 border-blue-500 cursor-pointer hover:shadow-xl hover:-translate-y-1 transition duration-300"
                        >
                            <h2 className="text-xl font-semibold text-gray-800">{course.title}</h2>
                            <p className="text-sm text-blue-600 font-medium mt-1">{course.id}</p>
                            <p className="text-xs text-gray-500 mt-3">Assignments: {assignments.filter(a => a.courseId === course.id).length}</p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}


// --- 5. STUDENT DASHBOARD COMPONENTS (UPDATED WITH GROUP LOGIC) ---

// Student Flow: Select Course -> Assignments Page
function StudentCourseDashboard({ user, assignments, onConfirmSubmission, groups }) {
    const myAssignments = useMemo(() => assignments.filter((a) => (a.assignedTo || []).includes(user.collegeId)), [assignments, user.collegeId]);
    
    const myCourses = useMemo(() => {
        const uniqueCourseIds = [...new Set(myAssignments.map(a => a.courseId).filter(id => id))];
        return MOCK_COURSES.filter(c => uniqueCourseIds.includes(c.id));
    }, [myAssignments]);

    const [selectedCourse, setSelectedCourse] = useState(null);

    if (selectedCourse) {
        return (
            <StudentAssignmentPage
                user={user}
                course={selectedCourse}
                assignments={myAssignments.filter(a => a.courseId === selectedCourse.id)}
                onBack={() => setSelectedCourse(null)}
                onConfirmSubmission={onConfirmSubmission}
                groups={groups} // NEW: Pass groups
            />
        );
    }

    return (
        <div className="space-y-6 p-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-6">Enrolled Courses</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myCourses.length === 0 ? (
                    <div className="md:col-span-3 bg-white p-8 rounded-2xl shadow text-center text-gray-500 border border-gray-200">
                        <BookOpen size={24} className="mx-auto mb-2" />
                        No assignments found for any course.
                    </div>
                ) : (
                    myCourses.map(course => (
                        <div
                            key={course.id}
                            onClick={() => setSelectedCourse(course)}
                            className="bg-white p-6 rounded-2xl shadow-lg border-t-4 border-green-500 cursor-pointer hover:shadow-xl hover:-translate-y-1 transition duration-300"
                        >
                            <h2 className="text-xl font-semibold text-gray-800">{course.title}</h2>
                            <p className="text-sm text-green-600 font-medium mt-1">{course.id}</p>
                            <p className="text-xs text-gray-500 mt-3">Assignments: {myAssignments.filter(a => a.courseId === course.id).length}</p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

// Student Flow: Assignment Page (Updated to use dynamic group state)
function StudentAssignmentPage({ user, course, assignments, onBack, onConfirmSubmission, groups }) {
    const todayISO = useMemo(() => new Date().toISOString().split("T")[0], []);

    const myAssignments = useMemo(() => assignments.filter((a) => (a.assignedTo || []).includes(user.collegeId)), [assignments, user.collegeId]);

    // Checks submission status based on individual or group status (Uses 'groups' state now)
    const getIsSubmitted = (a) => {
        if (a.submissionType === 'group') {
            return isGroupAcknowledged(a.id, user.collegeId, assignments, groups);
        }
        return Boolean(a.submissions?.[user.collegeId]?.submitted) || a.status === "submitted";
    };

    // Calculates assignment statistics for the status cards
    const counts = useMemo(() => {
        const total = myAssignments.length;
        const submitted = myAssignments.filter((a) => getIsSubmitted(a)).length;
        const overdue = myAssignments.filter((a) => {
            if (getIsSubmitted(a)) return false;
            return a.dueDate && a.dueDate < todayISO;
        }).length;
        const pending = total - submitted - overdue;
        return { total, submitted, pending, overdue };
    }, [myAssignments, todayISO, assignments, groups]); 

    return (
        <div className="space-y-6 p-6">
            <button onClick={onBack} className="text-green-600 hover:text-green-700 font-medium flex items-center mb-4 transition">
                <span className="mr-2">⬅</span> Back to Courses
            </button>
            {/* ... Stats Cards ... */}
            <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <StatCard title="Total" value={counts.total} icon={BookOpen} accent="blue" />
                <StatCard title="Submitted" value={counts.submitted} icon={CheckCircle} accent="green" />
                <StatCard title="Pending" value={counts.pending} icon={Clock} accent="yellow" />
                <StatCard title="Overdue" value={counts.overdue} icon={XCircle} accent="red" />
            </section>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myAssignments.length === 0 && <div className="md:col-span-3 bg-white p-8 rounded-2xl shadow text-center text-gray-500 border border-gray-200">No assignments assigned to you in this course.</div>}
                {myAssignments.map((a) => {
                    const isSubmitted = getIsSubmitted(a);
                    const isOverdue = !isSubmitted && a.dueDate && a.dueDate < todayISO;
                    
                    // Group check uses the new state
                    const groupInfo = getStudentGroup(a.id, user.collegeId, groups);
                    const isGroupLeaderForThis = a.submissionType === 'group' && isGroupLeader(a.id, user.collegeId, groups);
                    const hasGroup = !!groupInfo;

                    return (
                        <div key={a.id} className={`bg-white rounded-2xl p-5 shadow-lg border-t-4 ${isSubmitted ? 'border-green-500' : isOverdue ? 'border-red-500' : 'border-blue-500'} transition duration-300`}>
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-800">{a.title}</h3>
                                    <div className="text-xs text-gray-500 flex items-center mt-1">
                                        <Clock size={14} className="mr-1" /> Due: {formatDate(a.dueDate)}
                                    </div>
                                </div>
                                <StatusBadge status={isSubmitted ? "submitted" : isOverdue ? "overdue" : a.status || "not_started"} />
                            </div>

                            <div className="flex items-center text-sm mb-3">
                                {a.submissionType === 'group' ? <Users size={16} className="mr-1 text-blue-600" /> : <User size={16} className="mr-1 text-green-600" />}
                                <span className="font-medium text-gray-700">{a.submissionType === 'group' ? 'Group Submission' : 'Individual Submission'}</span>
                                {isGroupLeaderForThis && <span className="ml-2 text-xs text-red-500 font-bold">(Group Leader)</span>}
                                {groupInfo && <span className="ml-2 text-xs text-purple-500 font-bold">({groupInfo.groupId})</span>}
                            </div>

                            <p className="text-sm text-gray-600 mb-4 h-12 overflow-hidden">{a.description}</p>

                            {!hasGroup && a.submissionType === 'group' && (
                                <div className="bg-yellow-50 text-yellow-800 text-xs p-3 rounded-xl border border-yellow-300">
                                    <span className="font-semibold">Note:</span> Your professor has not assigned you to a group yet.
                                </div>
                            )}

                            <div className="flex gap-3 mt-4">
                                <a href={a.driveLink || a.link || "#"} target="_blank" rel="noreferrer" className="flex-1 text-center border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition">
                                    Open Link
                                </a>
                                {isSubmitted ? (
                                    <div className="flex-1 text-center py-2 rounded-xl bg-green-600 text-white text-sm font-semibold">Acknowledged</div>
                                ) : (
                                    (a.submissionType === 'individual' || isGroupLeaderForThis) && (
                                        <SubmissionModalButton assignment={a} onConfirmSubmission={onConfirmSubmission} />
                                    )
                                )}
                                {a.submissionType === 'group' && hasGroup && !isGroupLeaderForThis && !isSubmitted && (
                                    <div className="flex-1 text-center py-2 rounded-xl bg-gray-200 text-gray-600 text-sm font-semibold">Waiting for Leader</div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// Submission Modal Handler
function SubmissionModalButton({ assignment, onConfirmSubmission }) {
    const [showStep1, setShowStep1] = useState(false);
    const [showFinal, setShowFinal] = useState(false);

    const closeAllModals = () => { setShowStep1(false); setShowFinal(false); };
    const step1Confirm = () => { setShowStep1(false); setShowFinal(true); };
    const finalConfirm = () => {
        onConfirmSubmission(assignment.id);
        setTimeout(() => { closeAllModals(); }, 120);
    };

    return (
        <>
            <button onClick={() => setShowStep1(true)} className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition">
                Acknowledge & Submit
            </button>

            {showStep1 && (
                <Modal onClose={closeAllModals}>
                    <div className="max-w-md w-full">
                        <div className="flex justify-between items-start mb-4"><h3 className="text-xl font-bold text-gray-800">Confirm Submission</h3></div>
                        <p className="text-sm text-gray-700 mb-4">You are about to acknowledge submission for: **{assignment.title}**</p>
                        <div className="mb-5 bg-blue-50 p-4 rounded-xl border border-blue-200">
                            <p className="font-semibold text-blue-800 text-sm mb-2">Pre-Submission Checklist:</p>
                            <ul className="list-disc pl-5 text-sm text-blue-700 space-y-1">
                                <li>Have you completed all requirements?</li>
                                <li>Is your work uploaded to the official link?</li>
                                <li>Are you the group leader (if group submission)?</li>
                            </ul>
                        </div>
                        <div className="flex justify-end gap-3">
                            <button onClick={closeAllModals} className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 transition">Cancel</button>
                            <button onClick={step1Confirm} className="px-4 py-2 rounded-xl bg-green-600 text-white font-medium hover:bg-green-700 transition">Yes, I have submitted</button>
                        </div>
                    </div>
                </Modal>
            )}

            {showFinal && (
                <Modal onClose={closeAllModals}>
                    <div className="max-w-sm w-full">
                        <div className="flex justify-between items-start mb-4"><h3 className="text-xl font-bold text-gray-800">Final Confirmation</h3></div>
                        <p className="text-sm text-gray-700 mb-4">Marking this as submitted is final. Proceed?</p>
                        <div className="mb-4 bg-red-50 p-3 rounded-xl text-sm text-red-700 border border-red-200">Submission will be recorded with current timestamp.</div>
                        <div className="flex justify-end gap-3">
                            <button onClick={() => setShowFinal(false)} className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 transition">Go Back</button>
                            <button onClick={finalConfirm} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 transition">Confirm Acknowledgment</button>
                        </div>
                    </div>
                </Modal>
            )}
        </>
    );
}

// --- 6. MAIN DASHBOARD & APP ROUTER ---

// Dashboard Router (Chooses between Student/Professor view)
function Dashboard({ user, role, users, assignments, onCreateAssignment, onConfirmSubmission, onLogout, onDeleteAssignment, onUpdateAssignment, groups, onCreateGroup, onRemoveGroup }) {
    return (
        <div className="w-full min-h-screen">
            <header className="bg-white shadow-md">
                <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
                    <div className="flex items-center gap-3">
                        <GraduationCap size={28} className="text-blue-600" />
                        <h2 className="text-xl font-bold text-gray-800">Assignment Hub</h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-sm font-medium text-gray-700 hidden sm:inline">Welcome, {user.name} ({role.toUpperCase()})</span>
                        <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">{user.name?.[0]?.toUpperCase() || "U"}</div>
                        <button onClick={onLogout} className="bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600 transition text-sm">Logout</button>
                    </div>
                </div>
            </header>
            <main className="max-w-7xl mx-auto pb-8">
                {role === "student" ? (
                    <StudentCourseDashboard 
                        user={user} 
                        assignments={assignments} 
                        onConfirmSubmission={onConfirmSubmission} 
                        groups={groups} // Pass group state
                    />
                ) : (
                    <ProfessorCourseDashboard
                        user={user}
                        users={users} 
                        assignments={assignments}
                        onCreateAssignment={onCreateAssignment}
                        onDeleteAssignment={onDeleteAssignment}
                        onUpdateAssignment={onUpdateAssignment}
                        groups={groups} // Pass group state
                        onCreateGroup={onCreateGroup} // Pass group handlers
                        onRemoveGroup={onRemoveGroup} // Pass group handlers
                    />
                )}
            </main>
        </div>
    );
}


// --- 7. MAIN APP COMPONENT (STATE & LOGIC HANDLER) ---

export default function App() {
    const [role, setRole] = useState(null);
    const [user, setUser] = useState(null);
    const [users, setUsers] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [groups, setGroups] = useState({}); // NEW: State for group data
    const [page, setPage] = useState("login");
    const [selectedRegisterRole, setSelectedRegisterRole] = useState(null);

    // Initial Load & Session Persistence
    useEffect(() => {
        // Initial Mock Data setup (if localStorage is empty)
        const defaultUsers = [
            { name: "Student User", collegeId: "student1", password: "123", role: "student" }, 
            { name: "Another Student", collegeId: "student2", password: "123", role: "student" },
            { name: "Third Student", collegeId: "student3", password: "123", role: "student" },
            { name: "Admin Professor", collegeId: "admin1", password: "123", role: "admin" },
            { name: "Second Prof", collegeId: "admin2", password: "123", role: "admin" }
        ];

        const savedUsers = JSON.parse(localStorage.getItem("users")) || defaultUsers;
        const savedAssignments = JSON.parse(localStorage.getItem("assignments")) || [
            { id: "1678887654321", title: "Final Project", dueDate: "2025-11-20", driveLink: "#", description: "Design and implement a full-stack application.", createdBy: "admin1", assignedTo: ["student1", "student2", "student3"], submissions: {}, status: "not_started", assignMode: "all", submissionType: "group", courseId: "CS101" },
            { id: "1678887654322", title: "Essay 1", dueDate: "2025-10-01", driveLink: "#", description: "Write a 5-page essay on the future of AI.", createdBy: "admin1", assignedTo: ["student1"], submissions: {}, status: "not_started", assignMode: "selected", submissionType: "individual", courseId: "ENG300" }
        ];
        const savedGroups = JSON.parse(localStorage.getItem("groups")) || {
            // Initial mock group data for the sample assignment
            "1678887654321": { "Alpha": ["student1", "student2"], "Beta": ["student3"] } 
        };
        const savedSession = JSON.parse(localStorage.getItem("session"));
        
        setUsers(savedUsers);
        setAssignments(savedAssignments);
        setGroups(savedGroups); // Load groups
        
        if (savedSession) {
            setUser(savedSession);
            setRole(savedSession.role);
            setPage("dashboard");
        }
    }, []);

    // Helper to update state and localStorage synchronously for assignments
    const updateAssignments = (updated) => {
        setAssignments(updated);
        localStorage.setItem("assignments", JSON.stringify(updated));
    }
    
    // NEW: Helper to update state and localStorage synchronously for groups
    const updateGroups = (updated) => {
        setGroups(updated);
        localStorage.setItem("groups", JSON.stringify(updated));
    };


    // Handles Registration
    const handleRegister = (newUser) => {
        const updatedUsers = [...users, newUser];
        setUsers(updatedUsers);
        localStorage.setItem("users", JSON.stringify(updatedUsers));

        if (newUser.role === "student") {
            setAssignments((prev) => {
                const updated = prev.map((a) => {
                    const mode = a.assignMode || "selected";
                    if (mode === "all" && !(a.excludeStudents || []).includes(newUser.collegeId)) {
                        const assignedTo = Array.from(new Set([...(a.assignedTo || []), newUser.collegeId]));
                        return { ...a, assignedTo };
                    }
                    return a;
                });
                localStorage.setItem("assignments", JSON.stringify(updated));
                return updated;
            });
        }

        window.alert("Registration successful! Please login.");
        setPage("login");
        setSelectedRegisterRole(null);
    };

    // Handles Login
    const handleLogin = (credentials) => {
        const found = users.find(
            (u) => u.collegeId === credentials.collegeId && u.password === credentials.password
        );
        if (found) {
            setUser(found);
            setRole(found.role);
            localStorage.setItem("session", JSON.stringify(found));
            setPage("dashboard");
        } else {
            window.alert("Invalid credentials!");
        }
    };

    // Handles Logout
    const handleLogout = () => {
        setUser(null);
        setRole(null);
        localStorage.removeItem("session");
        setPage("login");
    };

    // Handles Assignment Creation
    const handleCreateAssignment = (newAssignment) => {
        const allStudentIds = users.filter((u) => u.role === "student").map((s) => s.collegeId);
        const mode = newAssignment.assignMode;

        let assignedTo = [];
        if (mode === "all") {
            assignedTo = allStudentIds;
        } else {
            assignedTo = newAssignment.selectedStudents || [];
        }

        const assignment = {
            ...newAssignment,
            id: Date.now().toString(),
            createdBy: user.collegeId,
            assignedTo,
            submissions: {},
            status: "not_started",
        };

        const updatedAssignments = [...assignments, assignment];
        updateAssignments(updatedAssignments);
    };

    // Handles Assignment Deletion
    const handleDeleteAssignment = (assignmentId) => {
        setAssignments((prev) => {
            const updated = prev.filter((a) => a.id !== assignmentId);
            updateAssignments(updated);
            return updated;
        });
        
        // Also remove group data associated with this assignment
        setGroups(prev => {
            const { [assignmentId]: _, ...rest } = prev;
            updateGroups(rest);
            return rest;
        });
    };

    // Handles Assignment Update
    const handleUpdateAssignment = (updatedAssignment) => {
        setAssignments((prev) => {
            const updated = prev.map((a) => (a.id === updatedAssignment.id ? { ...a, ...updatedAssignment } : a));
            updateAssignments(updated);
            return updated;
        });
    };

    // Handles Student Submission/Acknowledgment
    const handleConfirmSubmission = (assignmentId) => {
        setAssignments((prev) => {
            const updated = prev.map((a) => {
                if (a.id === assignmentId) {
                    return {
                        ...a,
                        submissions: {
                            ...(a.submissions || {}),
                            [user.collegeId]: { submitted: true, date: new Date().toISOString().split("T")[0] },
                        },
                    };
                }
                return a;
            });
            updateAssignments(updated);
            return updated;
        });
    };
    
    // NEW: Handler for creating/updating a group
    const handleCreateGroup = (assignmentId, groupId, studentIds) => {
        updateGroups(prev => {
            const assignmentGroups = { ...prev[assignmentId] };
            
            // 1. Remove these students from any other groups for this assignment
            for (const existingGroupId in assignmentGroups) {
                assignmentGroups[existingGroupId] = assignmentGroups[existingGroupId]
                    .filter(id => !studentIds.includes(id));
            }

            // 2. Add or overwrite the specified group
            assignmentGroups[groupId] = studentIds;

            // 3. Clean up empty groups
            Object.keys(assignmentGroups).forEach(key => {
                if (assignmentGroups[key].length === 0) {
                    delete assignmentGroups[key];
                }
            });

            return { ...prev, [assignmentId]: assignmentGroups };
        });
    };

    // NEW: Handler for removing a group
    const handleRemoveGroup = (assignmentId, groupId) => {
        updateGroups(prev => {
            const newAssignmentGroups = { ...prev[assignmentId] };
            delete newAssignmentGroups[groupId];
            
            // Clean up if this was the last group
            const updatedGroups = { ...prev, [assignmentId]: newAssignmentGroups };
            if (Object.keys(newAssignmentGroups).length === 0) {
                delete updatedGroups[assignmentId];
            }
            
            return updatedGroups;
        });
    };


    // --- RENDER ROUTING ---
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            {/* Renders Role Selection / Registration Forms */}
            {page === "register" && !selectedRegisterRole && (
                <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md text-center border-t-4 border-blue-500">
                    <h2 className="text-2xl font-bold text-blue-600 mb-6">Register As</h2>
                    <div className="flex flex-col gap-4">
                        <button onClick={() => setSelectedRegisterRole("student")} className="bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition">Student (🎓)</button>
                        <button onClick={() => setSelectedRegisterRole("admin")} className="bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition">Professor (🧑‍💼)</button>
                        <button onClick={() => setPage("login")} className="text-gray-600 text-sm underline mt-2">Back to Login</button>
                    </div>
                </div>
            )}

            {page === "register" && selectedRegisterRole && (
                <RegisterForm onRegister={handleRegister} onBack={() => setSelectedRegisterRole(null)} role={selectedRegisterRole} />
            )}

            {/* Renders Login Form */}
            {page === "login" && <LoginForm onLogin={handleLogin} onSwitch={() => setPage("register")} />}

            {/* Renders Main Dashboard */}
            {page === "dashboard" && user && (
                <Dashboard
                    user={user}
                    role={role}
                    users={users}
                    assignments={assignments}
                    onCreateAssignment={handleCreateAssignment}
                    onConfirmSubmission={handleConfirmSubmission}
                    onLogout={handleLogout}
                    onDeleteAssignment={handleDeleteAssignment}
                    onUpdateAssignment={handleUpdateAssignment}
                    // NEW: Pass state and handlers for group management
                    groups={groups}
                    onCreateGroup={handleCreateGroup}
                    onRemoveGroup={handleRemoveGroup}
                />
            )}
        </div>
    );
}
