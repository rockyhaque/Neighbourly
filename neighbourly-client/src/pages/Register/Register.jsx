import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { IoEyeOffOutline } from "react-icons/io5";
import { MdOutlineRemoveRedEye } from "react-icons/md";
import toast from "react-hot-toast";
import { imageUpload } from "../../api/utils";
import useAuth from "../../hooks/useAuth";
import { CgSpinnerTwoAlt } from "react-icons/cg";
import authBanner from "../../assets/img/specialty.png";

const Register = () => {
  const [showPass, setShowPass] = useState(false);
  const navigate = useNavigate();

  const { createUser, loading, setLoading } = useAuth();

  //react hook form
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    const { email, name, password } = data;
    const image = data.image?.[0];

    try {
      setLoading(true);

      // Upload img & get the live url (or fallback avatar)
      const image_url = image
        ? await imageUpload(image)
        : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop";

      // User Registration directly with PostgreSQL backend
      await createUser(email, password, name, image_url);

      toast.success("Registration Successful! Welcome to Neighbourly! 🎉");
      navigate("/");
    } catch (err) {
      const msg =
        err.response?.data?.message || err.message || "Registration failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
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
            <p className="text-xl text-gray-700 text-center font-bold">
              Join Neighbourly Today
            </p>
            <p className="text-xs text-gray-500 text-center mt-1">
              Create your account to discover trusted local workers
            </p>

            <form onSubmit={handleSubmit(onSubmit)}>
              {/* Name */}
              <div className="mt-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  Full Name
                </label>
                <input
                  className="bg-gray-100 text-gray-800 focus:outline-none focus:ring-2 focus:ring-sky-500 border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                  type="text"
                  placeholder="e.g. John Doe"
                  {...register("name", { required: true })}
                />
                {errors.name && (
                  <span className="text-red-500 font-semibold text-sm mt-1 block">
                    *Name is required
                  </span>
                )}
              </div>

              {/* Email */}
              <div className="mt-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  Email Address
                </label>
                <input
                  className="bg-gray-100 text-gray-800 focus:outline-none focus:ring-2 focus:ring-sky-500 border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                  type="email"
                  placeholder="name@example.com"
                  {...register("email", { required: true })}
                />
                {errors.email && (
                  <span className="text-red-500 font-semibold text-sm mt-1 block">
                    *Email is required
                  </span>
                )}
              </div>

              {/* Password */}
              <div className="mt-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    className="bg-gray-100 text-gray-800 focus:outline-none focus:ring-2 focus:ring-sky-500 border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                    type={showPass ? "text" : "password"}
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
              </div>

              {/* Image upload */}
              <div className="mt-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  Profile Photo (Optional)
                </label>
                <input
                  type="file"
                  name="image"
                  className="file-input file-input-bordered file-input-sm w-full"
                  accept="image/*"
                  {...register("image")}
                />
              </div>

              <div className="mt-8">
                <button
                  disabled={loading}
                  type="submit"
                  className="bg-gradient-to-r from-sky-900 to-zinc-900 hover:from-sky-800 hover:to-zinc-800 text-white font-bold py-2.5 px-4 w-full rounded shadow cursor-pointer transition flex items-center justify-center"
                >
                  {loading ? (
                    <CgSpinnerTwoAlt className="animate-spin text-xl m-auto" />
                  ) : (
                    "Register"
                  )}
                </button>
              </div>
            </form>

            <div className="mt-6 flex items-center justify-center gap-3">
              <span className="border-b flex-1" />
              <Link
                to="/login"
                className="text-xs text-sky-600 font-semibold uppercase hover:underline text-center sm:whitespace-nowrap"
              >
                Already have an account? Sign In
              </Link>
              <span className="border-b flex-1" />
            </div>
          </div>
        </div>
    </div>
  );
};

export default Register;
