import axios from "axios";

export const axiosCommon = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001",
});

const useAxiosCommon = () => {
  return axiosCommon;
};

export default useAxiosCommon;
 