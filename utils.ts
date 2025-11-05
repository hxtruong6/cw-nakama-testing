export const handleError = async (error: any) => {
  console.error("Error:", error);
  // Try to extract more detailed error information
  if (error && typeof error === "object" && "message" in error) {
    console.error("Error message:", (error as { message: string }).message);
  }
  if (error && typeof error === "object" && "code" in error) {
    console.error("Error code:", (error as { code: number }).code);
  }
  // If error has a json method (for Response objects)
  if (
    error &&
    typeof error === "object" &&
    "json" in error &&
    typeof (error as { json: () => Promise<any> }).json === "function"
  ) {
    try {
      const errorData = await (error as { json: () => Promise<any> }).json();
      console.error("Error details:", errorData);
    } catch (jsonError) {
      console.error("Could not parse error JSON:", jsonError);
    }
  }
};
