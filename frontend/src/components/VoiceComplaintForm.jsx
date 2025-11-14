import React, { useState, useEffect } from "react";
import { complaintAPI } from "../services/api";
import toast from "react-hot-toast";
import {
  X,
  Upload,
  MapPin,
  Sparkles,
  Mic,
  MicOff,
  Navigation,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useOffline } from "../hooks/useOffline";
import useSpeechRecognition from "../hooks/useSpeechRecognition";
import {
  locationData,
  getStates,
  getDistricts,
  getBlocks,
} from "../data/locations";

const VoiceComplaintForm = ({ onClose }) => {
  const { user } = useAuth();
  const { isOnline } = useOffline();
  const [currentStep, setCurrentStep] = useState(1);
  const [isVoiceActive, setIsVoiceActive] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "other",
    state: "",
    district: "",
    block: "",
    image: null,
  });

  // AI processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiResults, setAiResults] = useState(null);

  // Location data
  const [states] = useState(getStates());
  const [districts, setDistricts] = useState([]);
  const [blocks, setBlocks] = useState([]);

  // Speech recognition
  const {
    isListening,
    transcript,
    startListening,
    stopListening,
    isSupported,
  } = useSpeechRecognition();

  // Handle speech recognition transcript
  useEffect(() => {
    if (transcript && isVoiceActive) {
      // Update form fields based on current step
      switch (currentStep) {
        case 1: // Image upload step - not applicable
          break;
        case 2: // AI processing step - not applicable
          break;
        case 3: // Location step
          // Try to extract location information from transcript
          const lowerTranscript = transcript.toLowerCase();

          // Check for state
          if (!formData.state) {
            const foundState = states.find((state) =>
              lowerTranscript.includes(state.toLowerCase())
            );
            if (foundState) {
              handleStateChange(foundState);
            }
          }

          // Check for district
          if (formData.state && !formData.district && districts.length > 0) {
            const foundDistrict = districts.find((district) =>
              lowerTranscript.includes(district.toLowerCase())
            );
            if (foundDistrict) {
              handleDistrictChange(foundDistrict);
            }
          }

          // Check for block
          if (formData.district && !formData.block && blocks.length > 0) {
            const foundBlock = blocks.find((block) =>
              lowerTranscript.includes(block.toLowerCase())
            );
            if (foundBlock) {
              setFormData((prev) => ({
                ...prev,
                block: foundBlock,
              }));
            }
          }
          break;
        case 4: // Review step
          // Could be used for confirmation or other actions
          break;
        default:
          break;
      }
    }
  }, [transcript, isVoiceActive, currentStep]);

  useEffect(() => {
    const handleFlow = async () => {
      console.log("Handling flow for step:", currentStep);
      
      // Step 1 → Step 2 automatically when image chosen
      if (currentStep === 1 && formData.image) {
        console.log("Moving from step 1 to 2 (image selected)");
        nextStep();
        return;
      }

      // Step 2 → Process AI → Move to 3
      if (currentStep === 2 && !aiResults && !isProcessing) {
        console.log("Processing image with AI in step 2");
        await processImageWithAI();
        return; // Do NOT call nextStep() here, processImageWithAI already moves steps
      }

      // Step 3 → Auto-fill user location → move to step 4
      if (currentStep === 3) {
        console.log("Handling location auto-fill in step 3");
        if (!formData.state || !formData.district || !formData.block) {
          // Check if user has location data
          if (user?.location?.state && user?.location?.district && user?.location?.block) {
            setFormData((prev) => ({
              ...prev,
              state: user.location.state,
              district: user.location.district,
              block: user.location.block,
            }));
            
            console.log("Auto-filled location from user data:", {
              state: user.location.state,
              district: user.location.district,
              block: user.location.block
            });
          } else {
            console.warn("User location data is incomplete:", user?.location || "No location data");
            // Set default location if user data is missing
            setFormData((prev) => ({
              ...prev,
              state: "Delhi",
              district: "Central Delhi",
              block: "Connaught Place",
            }));
            
            console.log("Using default location:", {
              state: "Delhi",
              district: "Central Delhi",
              block: "Connaught Place"
            });
          }
        } else {
          console.log("Location already filled:", {
            state: formData.state,
            district: formData.district,
            block: formData.block
          });
        }

        console.log("Moving from step 3 to 4");
        nextStep();
        return;
      }

      // Step 4 → Auto-submit
      if (currentStep === 4) {
        console.log("Auto-submitting complaint in step 4");
        await handleSubmit();
      }
    };

    handleFlow();
  }, [currentStep, formData.image]);

  // Toggle voice control
  const toggleVoiceControl = () => {
    if (!isSupported) {
      toast.error("Speech recognition is not supported in your browser");
      return;
    }

    if (isListening) {
      stopListening();
      setIsVoiceActive(false);
    } else {
      startListening();
      setIsVoiceActive(true);
      toast.success("Voice control activated! Speak to fill form fields");
    }
  };

  // Handle state change
  const handleStateChange = (stateName) => {
    console.log("Setting state:", stateName);
    setFormData((prev) => ({
      ...prev,
      state: stateName,
      district: "",
      block: "",
    }));
    const newDistricts = getDistricts(stateName);
    console.log("Available districts for", stateName, ":", newDistricts);
    setDistricts(newDistricts);
    setBlocks([]);
  };

  // Handle district change
  const handleDistrictChange = (districtName) => {
    console.log("Setting district:", districtName);
    setFormData((prev) => ({
      ...prev,
      district: districtName,
      block: "",
    }));
    const newBlocks = getBlocks(formData.state, districtName);
    console.log("Available blocks for", formData.state, districtName, ":", newBlocks);
    setBlocks(newBlocks);
  };

  // Handle image upload
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({
        ...prev,
        image: file,
      }));
    }
  };

  // Process image with AI
  const processImageWithAI = async () => {
    if (!formData.image) {
      console.warn("No image selected for AI processing");
      toast.error("Please upload an image first");
      return;
    }

    console.log("Starting AI processing for image:", formData.image.name);
    setIsProcessing(true);
    try {
      const formDataObj = new FormData();
      formDataObj.append("image", formData.image);

      const response = await complaintAPI.processImage(formDataObj);
      console.log("AI processing response:", response.data);

      if (response.data?.description) {
        setAiResults(response.data);
        setFormData((prev) => ({
          ...prev,
          title: response.data.title || prev.title,
          description: response.data.description,
          category: response.data.category || prev.category,
        }));
        setCurrentStep(3); // Move to location selection
        toast.success("Image processed successfully!");
        console.log("AI processing completed successfully");
      } else {
        console.error("Invalid response from AI processing:", response.data);
        throw new Error("Invalid response from AI processing");
      }
    } catch (error) {
      console.error("AI Processing Error:", error);
      // More user-friendly error message
      const errorMessage = error.response?.data?.error || error.message;
      if (errorMessage.includes("Python dependencies not installed")) {
        toast.error(
          "AI processing requires Python dependencies. Please contact admin.",
          {
            duration: 8000,
          }
        );
      } else {
        toast.error(`Failed to process image: ${errorMessage}`, {
          duration: 5000,
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Submit complaint
  const handleSubmit = async (e) => {
    if(e) e.preventDefault();

    console.log("Submitting complaint with data:", formData);
    console.log("User data:", user);

    if (!isOnline) {
      console.warn("Cannot submit complaint: User is offline");
      toast.error("You are offline. Please connect to the internet to submit.");
      return;
    }

    if (!formData.title || !formData.description || !formData.category) {
      console.warn("Cannot submit complaint: Missing required fields", {
        title: !!formData.title,
        description: !!formData.description,
        category: !!formData.category
      });
      toast.error("Please fill in all required fields");
      return;
    }

    if (!formData.state || !formData.district || !formData.block) {
      console.warn("Cannot submit complaint: Missing location details", {
        state: !!formData.state,
        district: !!formData.district,
        block: !!formData.block
      });
      toast.error("Please select location details");
      return;
    }

    // Check if user ID is available
    const userId = user?.id || user?._id;
    if (!userId) {
      console.error("Cannot submit complaint: User ID is missing");
      toast.error("User authentication error. Please log out and log back in.");
      return;
    }

    try {
      const complaintData = new FormData();
      complaintData.append("title", formData.title);
      complaintData.append("description", formData.description);
      complaintData.append("category", formData.category);
      
      // Properly format location data as a JSON string
      const locationData = {
        state: formData.state,
        district: formData.district,
        block: formData.block,
      };
      complaintData.append("location", JSON.stringify(locationData));

      if (formData.image) {
        complaintData.append("image", formData.image);
      }

      // Fix the user ID field - use submittedBy with correct user ID property
      complaintData.append("submittedBy", userId);
      complaintData.append("userName", user.name);

      console.log("Sending complaint data to backend with user ID:", userId);
      console.log("FormData contents:");
      for (let [key, value] of complaintData.entries()) {
        console.log(key, value);
      }

      await complaintAPI.create(complaintData);
      console.log("Complaint submitted successfully");
      toast.success("Complaint submitted successfully!");
      onClose();
    } catch (error) {
      console.error("Submission Error:", error);
      console.error("Error response:", error.response);
      console.error("Error request:", error.request);
      console.error("Error config:", error.config);
      
      // Try to get more detailed error information
      if (error.response) {
        console.error("Response data:", error.response.data);
        console.error("Response status:", error.response.status);
        console.error("Response headers:", error.response.headers);
      } else if (error.request) {
        console.error("Request data:", error.request);
      } else {
        console.error("Error message:", error.message);
      }
      
      toast.error(
        error.response?.data?.message || error.response?.data?.error || "Failed to submit complaint"
      );
    }
  };

  // Navigation functions
  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-800">
            Voice-Assisted Complaint
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-2">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    currentStep >= step
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {step}
                </div>
                {step < 4 && (
                  <div
                    className={`w-16 h-1 mx-2 ${
                      currentStep > step ? "bg-blue-600" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="text-sm text-gray-600">
            {currentStep === 1 && "Upload Image"}
            {currentStep === 2 && "AI Processing"}
            {currentStep === 3 && "Location Details"}
            {currentStep === 4 && "Review & Submit"}
          </div>
        </div>

        {/* Voice Control Toggle */}
        <div className="px-6 pb-4">
          <button
            onClick={toggleVoiceControl}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              isListening
                ? "bg-red-100 text-red-700 hover:bg-red-200"
                : "bg-blue-100 text-blue-700 hover:bg-blue-200"
            }`}
          >
            {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            {isListening ? "Stop Voice Control" : "Activate Voice Control"}
          </button>
          {isListening && (
            <div className="mt-2 text-sm text-gray-600">
              Listening... Speak to fill form fields
            </div>
          )}
        </div>

        {/* Form Content */}
        <div className="px-6 pb-6">
          {currentStep === 1 && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Upload Image</h3>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <Upload className="mx-auto mb-4 text-gray-400" size={48} />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label
                  htmlFor="image-upload"
                  className="cursor-pointer bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Select Image
                </label>
                {formData.image && (
                  <p className="mt-2 text-sm text-gray-600">
                    Selected: {formData.image.name}
                  </p>
                )}
              </div>
              <div className="flex justify-end">
                <button
                  onClick={nextStep}
                  disabled={!formData.image}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next: Process with AI
                </button>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">AI Image Processing</h3>
              {isProcessing ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                  <p className="text-gray-600">Analyzing image with AI...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {aiResults ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <Sparkles className="text-green-600 mt-1" size={20} />
                        <div>
                          <h4 className="font-medium text-green-800">
                            AI Analysis Complete
                          </h4>
                          <p className="text-sm text-green-700 mt-1">
                            {aiResults.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Sparkles
                        className="mx-auto mb-4 text-blue-600"
                        size={48}
                      />
                      <p className="text-gray-600 mb-4">
                        Click below to analyze your image with AI
                      </p>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <button
                      onClick={prevStep}
                      className="bg-gray-200 text-gray-800 px-6 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Back
                    </button>
                    <button
                      onClick={processImageWithAI}
                      disabled={isProcessing || aiResults}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <Sparkles size={20} />
                      {aiResults ? "Processed" : "Process with AI"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold">Location Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State *
                  </label>
                  <select
                    value={formData.state}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select State</option>
                    {states.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    District *
                  </label>
                  <select
                    value={formData.district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    disabled={!formData.state}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
                  >
                    <option value="">Select District</option>
                    {districts.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Block *
                  </label>
                  <select
                    value={formData.block}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        block: e.target.value,
                      }))
                    }
                    disabled={!formData.district}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
                  >
                    <option value="">Select Block</option>
                    {blocks.map((block) => (
                      <option key={block} value={block}>
                        {block}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={prevStep}
                  className="bg-gray-200 text-gray-800 px-6 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={nextStep}
                  disabled={
                    !formData.state || !formData.district || !formData.block
                  }
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <MapPin size={20} />
                  Continue
                </button>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <h3 className="text-lg font-semibold">Review & Submit</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter complaint title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    rows={4}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Describe your complaint..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="water">Water</option>
                    <option value="electricity">Electricity</option>
                    <option value="roads">Roads</option>
                    <option value="healthcare">Healthcare</option>
                    <option value="education">Education</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {(formData.state || formData.district || formData.block) && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-800 mb-2">Location</h4>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin size={16} />
                      {formData.state && `${formData.state}`}
                      {formData.district && `, ${formData.district}`}
                      {formData.block && `, ${formData.block}`}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={prevStep}
                  className="bg-gray-200 text-gray-800 px-6 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={!isOnline}
                  className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Navigation size={20} />
                  Submit Complaint
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoiceComplaintForm;