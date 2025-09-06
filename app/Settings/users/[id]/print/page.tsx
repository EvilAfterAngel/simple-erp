// app/Settings/users/[id]/print/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { User } from "lucide-react";
import { API_BASE_URL } from '@/config/defaults';
import { getUserIdPrintData } from "../../actions/UserPrintActions";
import { UserIdPrintData } from "../../types/userIdPrintTypes";

export default function PrintPage() {
  const params = useParams<{ id: string }>();
  const userId = params.id ? parseInt(params.id, 10) : null;
  
  const [data, setData] = useState<UserIdPrintData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!userId) {
        setError("Invalid user ID");
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        const response = await getUserIdPrintData(userId);
        setData(response);
      } catch (err: any) {
        console.error("Error fetching user ID data:", err);
        setError(err.message || "Failed to fetch user data. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [userId]);

  // Fixed: Check if organization exists before accessing its properties
  const logoUrl = data?.organization?.logo
    ? `${API_BASE_URL}${data.organization.logo}`
    : null;

  // Fixed: Check if user exists before accessing its properties
  const profileImageUrl = data?.user?.profile?.image
    ? data.user.profile.image.startsWith('http')
      ? data.user.profile.image // Already a full URL
      : `${API_BASE_URL}${data.user.profile.image}` // Construct full URL
    : null;

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p>Loading ID Card Data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen p-4 flex items-center justify-center">
      {/* ID Card Container with A7 dimensions */}
      {data && (
        <div className="mx-auto" style={{ 
          width: '105mm', 
          height: '74mm',
          maxWidth: '105mm',
          maxHeight: '74mm'
        }}>
          <div className="bg-white rounded-xl shadow-lg overflow-hidden border-2 border-gray-200"
               style={{ 
                 width: '105mm', 
                 height: '74mm'
               }}>
            
            {/* Organization Header */}
            <div className="bg-white p-2 border-b border-gray-200 h-12 flex items-center justify-center">
              {logoUrl && (
                <div className="flex justify-center items-center h-8">
                  <img
                    src={logoUrl}
                    alt={`${data.organization.name} Logo`}
                    className="max-h-full max-w-full object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>
            
            {/* Card Content */}
            <div className="flex flex-col bg-black text-white p-3 h-[calc(74mm-48px)]">
              <h2 className="text-center font-bold text-sm mb-2 border-b border-gray-600 pb-1">
                EMPLOYEE ID CARD
              </h2>
              
              <div className="flex gap-2 flex-1">
                {/* Left Column - Photo and Employee ID */}
                <div className="flex flex-col items-center gap-1 w-2/5">
                  {profileImageUrl ? (
                    <img
                      src={profileImageUrl}
                      alt={data.user.full_name}
                      className="w-20 h-20 rounded-full object-cover border-2 border-white"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center border-2 border-white">
                      <User size={36} className="text-white" />
                    </div>
                  )}
                  
                  <div className="text-center mt-1">
                    <span className="font-bold text-xs">{data.user.emp_id}</span>
                  </div>
                </div>

                {/* Right Column - User Details */}
                <div className="flex-1 space-y-1 text-xs relative">
                  <div>
                    <span className="text-[10px] text-gray-300 block">Full Name:</span>
                    <span className="font-bold">{data.user.full_name}</span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-300 block">Email:</span>
                    <span className="break-all">{data.user.email}</span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-300 block">Department:</span>
                    <span>{data.user.department.department_name}</span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-300 block">Branch:</span>
                    <span>{data.user.branch.name}</span>
                  </div>

                  {data.user.branch.address && (
                    <div>
                      <span className="text-[10px] text-gray-300 block">Address:</span>
                      <span className="text-[10px]">{data.user.branch.address}</span>
                    </div>
                  )}

                  {/* QR Code positioned at bottom right */}
                  <div className="absolute bottom-0 right-0 flex flex-col items-end">
                    {data.qrCodeUrl && (
                      <div className="bg-white p-1 rounded mb-1">
                        <img
                          src={data.qrCodeUrl}
                          alt={`QR Code for ${data.user.full_name}`}
                          className="w-12 h-12"
                        />
                      </div>
                    )}
                    
                    <div className="text-right">
                      <p className="text-[10px] text-gray-300">Valid through: {new Date().getFullYear() + 2}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}