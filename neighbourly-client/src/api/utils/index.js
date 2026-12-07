// Image upload utility with graceful fallback
import axios from "axios";

export const imageUpload = async (image) => {
  const fallbackUrl =
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop";

  if (!image) {
    return fallbackUrl;
  }

  const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
  if (!apiKey) {
    console.warn("VITE_IMGBB_API_KEY is not defined. Using default avatar.");
    return fallbackUrl;
  }

  try {
    const formData = new FormData();
    formData.append("image", image);

    const { data } = await axios.post(
      `https://api.imgbb.com/1/upload?key=${apiKey}`,
      formData
    );

    return data?.data?.display_url || fallbackUrl;
  } catch (err) {
    console.warn("Image upload failed, falling back to default photo:", err.message);
    return fallbackUrl;
  }
};
