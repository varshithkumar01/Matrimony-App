import React from 'react';
import { X, UserCircle, MapPin, Calendar, GraduationCap, Briefcase } from 'lucide-react';

// A single, unified interface for a full profile
interface Profile {
  profile_id: number;
  user_id: number;
  name: string;
  age: number;
  location: string;
  education: string;
  profession: string;
  image: string | null;
  interests: string[];
}

interface ModalProps {
  profile: Profile | null;
  onClose: () => void;
}

const ProfileCardModal = ({ profile, onClose }: ModalProps) => {
  // The modal will not render if the profile prop is null
  if (!profile) {
    return null;
  }

  return (
    // Backdrop for the modal, clicking it calls the onClose function
    <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4 animate-fade-in" onClick={onClose}>
      {/* Modal content, click propagation is stopped here */}
      <div 
        className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden transform transition-all animate-slide-up" 
        onClick={e => e.stopPropagation()}
      >
        <div className="relative">
          {profile.image ? (
            <img src={`http://localhost:5000/${profile.image}`} alt={profile.name} className="w-full h-64 object-cover" />
          ) : (
            <div className="w-full h-64 bg-gray-200 flex items-center justify-center">
              <UserCircle className="h-32 w-32 text-gray-400" />
            </div>
          )}
          <button onClick={onClose} className="absolute top-4 right-4 bg-white/70 backdrop-blur-sm p-2 rounded-full hover:bg-white transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <h3 className="text-2xl font-bold text-gray-900">{profile.name}</h3>
            <div className="flex items-center text-gray-600 mt-1">
              <Calendar className="h-4 w-4 mr-1.5" />
              <span className="text-sm">{profile.age} years old</span>
            </div>
          </div>
          <div className="space-y-2 border-t pt-4">
            <div className="flex items-center text-gray-700"><MapPin className="h-4 w-4 mr-2 text-rose-500" /><span className="text-sm">{profile.location}</span></div>
            <div className="flex items-center text-gray-700"><GraduationCap className="h-4 w-4 mr-2 text-rose-500" /><span className="text-sm">{profile.education}</span></div>
            <div className="flex items-center text-gray-700"><Briefcase className="h-4 w-4 mr-2 text-rose-500" /><span className="text-sm">{profile.profession}</span></div>
          </div>
          {profile.interests?.length > 0 && (
            <div className="border-t pt-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-2">Interests</h4>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map(interest => <span key={interest} className="px-3 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-medium">{interest}</span>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileCardModal;