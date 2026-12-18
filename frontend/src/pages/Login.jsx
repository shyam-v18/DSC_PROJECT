import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthForm, { Field } from "../components/AuthForm";

const Login = () => {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <AuthForm
      title="Welcome back"
      subtitle="Log in to book your seats."
      action="Log in"
      busyText="Logging in..."
      onSubmit={() => login(form.email, form.password)}
            footer={<>New here? <Link to="/signup" className="font-semibold text-marquee">Create account</Link></>}
    >
      <Field label="Email" type="email" name="email" value={form.email} onChange={change} autoComplete="email" />
      <Field label="Password" type="password" name="password" value={form.password} onChange={change} autoComplete="current-password" />
    </AuthForm>
  );
};

export default Login;