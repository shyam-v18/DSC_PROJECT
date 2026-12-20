import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthForm, { Field, SelectField } from "../components/AuthForm";

const COURSE_OPTIONS = [
  "BCA", "BBA", "BSc", "BCom", "BA", "BTech", "BE",
  "MCA", "MBA", "MSc", "MTech", "BEd", "BPharm", "BArch", "LLB", "MBBS",
];

const Signup = () => {
  const { signup } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    gender: "male",
    role: "student",
    year: "",
    course: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "role" && value !== "student") {
      setForm({ ...form, role: value, year: "", course: "" });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  return (
    <AuthForm
      title="Create account"
      subtitle="Join DSC and start booking seats."
      action="Sign up"
      busyText="Creating account..."
      onSubmit={() => signup(form)}
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-marquee">Log in</Link></>}
    >
      <Field label="Name" type="text" name="name" value={form.name} onChange={handleChange} placeholder="John Doe" autoComplete="name" />
      <Field label="Email" type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" autoComplete="email" />
      <Field label="Password" type="password" name="password" value={form.password} onChange={handleChange} minLength={6} placeholder="At least 6 characters" autoComplete="new-password" />

      <div className="grid grid-cols-2 gap-4">
        <SelectField label="Gender" name="gender" value={form.gender} onChange={handleChange}>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </SelectField>
        <SelectField label="Role" name="role" value={form.role} onChange={handleChange}>
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
          <option value="admin">Admin</option>
        </SelectField>
      </div>

      {form.role === "student" && (
        <div className="grid grid-cols-2 gap-4">
          <SelectField label="Year" name="year" value={form.year} onChange={handleChange} required>
            <option value="">Select year</option>
            <option value="1">1st Year</option>
            <option value="2">2nd Year</option>
            <option value="3">3rd Year</option>
            <option value="4">4th Year</option>
            <option value="5">5th Year</option>
          </SelectField>
          <div>
            <Field label="Course" type="text" name="course" value={form.course} onChange={handleChange} list="course-list" placeholder="e.g. BCA" />
            <datalist id="course-list">
              {COURSE_OPTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>
      )}
    </AuthForm>
  );
};

export default Signup;