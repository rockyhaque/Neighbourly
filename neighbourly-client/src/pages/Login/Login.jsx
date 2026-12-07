import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { IoEyeOffOutline } from "react-icons/io5";
import { MdOutlineRemoveRedEye } from "react-icons/md";
import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";
import { CgSpinnerTwoAlt } from "react-icons/cg";
import authBanner from "../../assets/img/specialty.png";

const Login = () => {
  const [showPass, setShowPass] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const from = location?.state || "/";
  const { signIn, loading, setLoading, resetPassword } = useAuth();

  //react hook form
  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
    setValue,
  } = useForm();

  const onSubmit = async (data) => {
    const { email, password } = data;

    try {
      setLoading(true);

      // sign in user
      await signIn(email, password);

      navigate(from, { replace: true });
      toast.success("Sign In Successful!");
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || "Failed to sign in";
      toast.error(msg);
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const email = getValues("email");
    if (!email) {
      return toast.error("Please write your email first!");
    }

    try {
      await resetPassword(email);
      toast.success("Please check your email!");
      setLoading(false);
    } catch (err) {
      toast.error(err.message || "Failed to reset password");
      setLoading(false);
    }
  };

  // demo login credentials
  const handleDemoLogin = (role) => {
    let email, password;

    if (role === "admin") {
      email = "admin@neighbourly.bd";
      password = "Admin@2025";
    } else if (role === "resident") {
      email = "resident@neighbourly.bd";
      password = "Resident@2025";
    } else if (role === "worker") {
      email = "worker@neighbourly.bd";
      password = "Worker@2025";
    }

    setValue("email", email);
    setValue("password", password);

    toast.success(
      `Loaded ${role} demo credentials. Click Login to continue!`
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gray-50">
      <div className="flex bg-white rounded-lg shadow-lg overflow-hidden w-full max-w-sm lg:max-w-4xl">
        <div
          className="hidden lg:block lg:w-1/2 bg-cover bg-center"
          style={{
            backgroundImage: `url(${authBanner})`,
          }}
        ></div>
            <div className="w-full p-8 lg:w-1/2">
              <div className="flex justify-center items-center mb-4">
                <img src="/logo.png" alt="Neighbourly" className="w-16 h-16" />
              </div>
              <p className="text-xl text-gray-600 text-center font-bold">
                Welcome back to Neighbourly!
              </p>
              <p className="text-xs text-gray-500 text-center mt-1">
                Log in with your email or use one-click demo credentials below
              </p>

              <form onSubmit={handleSubmit(onSubmit)}>
                {/* Demo Credentials button */}
                <div className="flex justify-center gap-2 mt-6">
                  <button
                    type="button"
                    onClick={() => handleDemoLogin("admin")}
                    className="text-xs md:text-sm bg-sky-600 hover:bg-sky-700 font-semibold text-white py-1.5 px-3 rounded shadow transition"
                  >
                    Admin Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoLogin("resident")}
                    className="text-xs md:text-sm bg-emerald-600 hover:bg-emerald-700 font-semibold text-white py-1.5 px-3 rounded shadow transition"
                  >
                    Resident Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoLogin("worker")}
                    className="text-xs md:text-sm bg-amber-600 hover:bg-amber-700 font-semibold text-white py-1.5 px-3 rounded shadow transition"
                  >
                    Worker Demo
                  </button>
                </div>

                {/* Email Authentication */}
                <div className="mt-6">
                  <label className="block text-gray-700 text-sm font-bold mb-2">
                    Email Address
                  </label>
                  <input
                    className="bg-gray-100 text-gray-800 focus:outline-none focus:ring-2 focus:ring-sky-500 border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                    type="email"
                    name="email"
                    placeholder="name@example.com"
                    {...register("email", { required: true })}
                  />
                  {errors.email && (
                    <span className="text-red-500 font-semibold text-sm mt-1 block">
                      *Email is required
                    </span>
                  )}
                </div>

                {/* password */}
                <div className="mt-4">
                  <div className="flex justify-between items-center">
                    <label className="block text-gray-700 text-sm font-bold mb-2">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      className="text-xs text-sky-600 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      className="bg-gray-100 text-gray-800 focus:outline-none focus:ring-2 focus:ring-sky-500 border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                      type={showPass ? "text" : "password"}
                      name="password"
                      placeholder="••••••••"
                      {...register("password", {
                        required: true,
                        minLength: 6,
                      })}
                    />
                    {/* Eye Icon */}
                    <span
                      className="absolute inset-y-0 right-3 flex items-center cursor-pointer text-xl text-gray-600"
                      onClick={() => setShowPass(!showPass)}
                    >
                      {showPass ? (
                        <IoEyeOffOutline />
                      ) : (
                        <MdOutlineRemoveRedEye />
                      )}
                    </span>
                  </div>
                </div>
                {errors.password?.type === "required" && (
                  <span className="text-red-500 font-semibold text-sm mt-2 block">
                    *Password is required
                  </span>
                )}
                {errors.password?.type === "minLength" && (
                  <span className="text-red-500 font-semibold text-sm mt-2 block">
                    Password must be at least 6 characters
                  </span>
                )}

                <div className="mt-8">
                  <button
                    disabled={loading}
                    type="submit"
                    className="bg-gradient-to-r from-sky-900 to-zinc-900 hover:from-sky-800 hover:to-zinc-800 text-white font-bold py-2.5 px-4 w-full rounded shadow cursor-pointer transition flex items-center justify-center"
                  >
                    {loading ? (
                      <CgSpinnerTwoAlt className="animate-spin text-xl m-auto" />
                    ) : (
                      "Login"
                    )}
                  </button>
                </div>
              </form>

          <div className="mt-6 flex items-center justify-center gap-3">
            <span className="border-b flex-1" />
            <Link
              to="/register"
              className="text-xs text-sky-600 font-semibold uppercase hover:underline text-center sm:whitespace-nowrap"
            >
              Don&apos;t have an account? Sign up
            </Link>
            <span className="border-b flex-1" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
