import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthForm, { Field } from "../components/AuthForm";

const Select = ({ label, options, ...props }) => (
  <label className="block text-sm font-medium">
    {label}
    <select className="input capitalize" {...props}>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  </label>
);

const Signup = () => {
  const { signup } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", gender: "male", role: "student" });
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <AuthForm
      title="Create your account"
      subtitle="It takes less than a minute."
      action="Create account"
      busyText="Creating account..."
      onSubmit={() => signup(form)}
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-marquee">Log in</Link></>}
    >
      <Field label="Name" name="name" value={form.name} onChange={change} autoComplete="name" />
      <Field label="Email" type="email" name="email" value={form.email} onChange={change} autoComplete="email" />
      <Field label="Password" type="password" name="password" value={form.password} onChange={change} minLength={6} autoComplete="new-password" />
      <div className="grid grid-cols-2 gap-4">
        <Select label="Gender" name="gender" value={form.gender} onChange={change} options={["male", "female", "other"]} />
        <Select label="Role" name="role" value={form.role} onChange={change} options={["student", "teacher","admin"]} />
      </div>
    </AuthForm>
  );
};

export default Signup;