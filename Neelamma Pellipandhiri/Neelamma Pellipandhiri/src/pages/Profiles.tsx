import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Search,
  MapPin,
  Calendar,
  GraduationCap,
  Briefcase,
  Heart,
  UserCircle,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

// Interface for a user profile card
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

// Interface for an interest request object
interface Interest {
  interest_id: number;
  status: 'pending' | 'accepted' | 'rejected';
  user_id: number;
}

const Profiles = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { socket } = useSocket();

  // State for data
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [filteredProfiles, setFilteredProfiles] = useState<Profile[]>([]);
  const [sentInterests, setSentInterests] = useState<Interest[]>([]);
  const [sentLikes, setSentLikes] = useState<number[]>([]); // Array of user IDs the current user has liked

  // State for UI controls
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAge, setSelectedAge] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedEducation, setSelectedEducation] = useState("");

  // Effect to fetch all necessary data on component load
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      try {
        // *** FIX: Corrected the Promise.all call to include all three requests properly ***
        const [profilesRes, sentInterestsRes, sentLikesRes] = await Promise.all([
          axios.get('http://localhost:5000/api/profiles', config),
          axios.get('http://localhost:5000/api/interests/sent', config),
          axios.get('http://localhost:5000/api/likes/sent', config),
        ]);
        
        const otherUsersProfiles = profilesRes.data.filter((p: Profile) => p.user_id !== user.user_id);
        setProfiles(otherUsersProfiles);
        setFilteredProfiles(otherUsersProfiles);
        setSentInterests(sentInterestsRes.data);
        setSentLikes(sentLikesRes.data);

      } catch (error: any) {
        if (error.response?.status === 401) {
          logout();
        } else {
          console.error("Failed to fetch page data:", error);
        }
      }
    };
    fetchData();
  }, [user, logout]);

  // Effect to apply filters to the profile list
  useEffect(() => {
    let tempProfiles = [...profiles];
    if (searchTerm) {
      tempProfiles = tempProfiles.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.location && p.location.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    if (selectedAge) {
      tempProfiles = tempProfiles.filter(p => p.age.toString() === selectedAge);
    }
    if (selectedLocation) {
      tempProfiles = tempProfiles.filter(p => p.location === selectedLocation);
    }
    if (selectedEducation) {
      tempProfiles = tempProfiles.filter(p =>
        p.education && p.education.toLowerCase().includes(selectedEducation.toLowerCase())
      );
    }
    setFilteredProfiles(tempProfiles);
  }, [searchTerm, selectedAge, selectedLocation, selectedEducation, profiles]);
  
  const handleLikeProfile = async (likedUserId: number) => {
    const token = localStorage.getItem('token');
    try {
      await axios.post(`http://localhost:5000/api/likes/${likedUserId}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setSentLikes(prev => [...prev, likedUserId]);
    } catch (error) {
      console.error("Failed to like profile", error);
      alert("You may have already liked this profile.");
    }
  };

  const handleSendInterest = async (receiverId: number) => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.post<Interest>('http://localhost:5000/api/interests/send', { receiverId }, { headers: { Authorization: `Bearer ${token}` } });
      setSentInterests(prev => [...prev, res.data]);
      if (socket && user) {
        socket.emit('send_interest_notification', { receiverId, senderName: user.first_name });
      }
      alert("Interest sent successfully. Wait for response!");
    } catch (error) {
      alert("Failed to send interest. You may have already sent one.");
    }
  };

  const getInterestButton = (profile: Profile) => {
    const interest = sentInterests.find(i => i.user_id === profile.user_id);
    if (interest) {
      switch (interest.status) {
        case 'pending': return <button disabled className="flex-1 text-sm py-2 px-4 rounded-lg bg-yellow-100 text-yellow-700">Interest Sent</button>;
        case 'accepted': return <button disabled className="flex-1 text-sm py-2 px-4 rounded-lg bg-green-100 text-green-700">Accepted</button>;
        case 'rejected': return <button disabled className="flex-1 text-sm py-2 px-4 rounded-lg bg-red-100 text-red-700">Rejected</button>;
        default: break;
      }
    }
    return <button onClick={() => handleSendInterest(profile.user_id)} className="flex-1 border-2 border-rose-500 text-rose-600 py-2 px-4 rounded-lg font-medium hover:bg-rose-500 hover:text-white transition-all duration-300">Send Interest</button>;
  };

  const ageOptions = React.useMemo(() => [...new Set(profiles.map(p => p.age))].sort((a, b) => a - b), [profiles]);
  const locationOptions = React.useMemo(() => [...new Set(profiles.map(p => p.location).filter(Boolean))].sort(), [profiles]);
  const educationOptions = React.useMemo(() => [...new Set(profiles.map(p => (p.education ? p.education.split(" ")[0] : null)).filter((edu): edu is string => edu !== null))].sort(), [profiles]);

  return (
    <div className="py-8 bg-gradient-to-br from-rose-50 to-pink-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-4 mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Browse Profiles</h1>
          <p className="text-xl text-gray-600">Find your perfect match from our verified profiles</p>
        </div>
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2 relative"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" /><input type="text" placeholder="Search by name..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500" /></div>
            <select value={selectedAge} onChange={(e) => setSelectedAge(e.target.value)} className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500"><option value="">All Ages</option>{ageOptions.map(age => <option key={age} value={age}>{age} years</option>)}</select>
            <select value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)} className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500"><option value="">All Locations</option>{locationOptions.map(loc => <option key={loc} value={loc}>{loc}</option>)}</select>
            <select value={selectedEducation} onChange={(e) => setSelectedEducation(e.target.value)} className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500"><option value="">All Education</option>{educationOptions.map(edu => <option key={edu} value={edu}>{edu}</option>)}</select>
          </div>
        </div>
        <div className="flex justify-between items-center mb-6">
          <p className="text-gray-600">Showing {filteredProfiles.length} profile{filteredProfiles.length !== 1 ? "s" : ""}</p>
          <button onClick={() => navigate('/dashboard', { state: { defaultTab: 'chats' } })} className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:shadow-lg hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105">
            <MessageSquare size={18} />
            View My Chats
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProfiles.map((profile) => {
            const hasLiked = sentLikes.includes(profile.user_id);
            return (
              <div key={profile.profile_id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="relative">
                  {profile.image ? <img src={`http://localhost:5000/${profile.image}`} alt={profile.name} className="w-full h-64 object-cover" /> : <div className="w-full h-64 bg-gray-200 flex items-center justify-center"><UserCircle className="h-32 w-32 text-gray-400" /></div>}
                  <div className="absolute top-4 right-4">
                    {/* *** FIX: Corrected and functional like button *** */}
                    <button
                      onClick={() => !hasLiked && handleLikeProfile(profile.user_id)}
                      disabled={hasLiked}
                      className={`bg-white/90 backdrop-blur-sm p-2 rounded-full transition-colors duration-300 group ${hasLiked ? 'text-rose-500 cursor-not-allowed' : 'text-gray-500 hover:text-rose-500'}`}
                    >
                      <Heart className={`h-5 w-5 group-hover:scale-110 transition-transform ${hasLiked ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
                <div className="p-6">
                  <div className="flex flex-col justify-between h-full">
                    <div className="space-y-4">
                      <div><h3 className="text-xl font-bold text-gray-900">{profile.name}</h3><div className="flex items-center text-gray-600 mt-1"><Calendar className="h-4 w-4 mr-1" /><span className="text-sm">{profile.age} years old</span></div></div>
                      <div className="space-y-2">
                        <div className="flex items-center text-gray-600"><MapPin className="h-4 w-4 mr-2 text-rose-500" /><span className="text-sm">{profile.location}</span></div>
                        <div className="flex items-center text-gray-600"><GraduationCap className="h-4 w-4 mr-2 text-rose-500" /><span className="text-sm">{profile.education}</span></div>
                        <div className="flex items-center text-gray-600"><Briefcase className="h-4 w-4 mr-2 text-rose-500" /><span className="text-sm">{profile.profession}</span></div>
                      </div>
                      {profile.interests?.length > 0 && <div><h4 className="text-sm font-medium text-gray-900 mb-2">Interests</h4><div className="flex flex-wrap gap-2">{profile.interests.map(i => <span key={i} className="px-3 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-medium">{i}</span>)}</div></div>}
                    </div>
                    <div className="flex space-x-3 pt-4 mt-auto">
                      <button className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 text-white py-2 px-4 rounded-lg font-medium hover:from-rose-600 hover:to-pink-600">View Profile</button>
                      {getInterestButton(profile)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {filteredProfiles.length === 0 && <div className="text-center py-12"><div className="space-y-4"><div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto"><Search className="h-12 w-12 text-gray-400" /></div><h3 className="text-xl font-semibold text-gray-900">No profiles found</h3><p className="text-gray-600">Try adjusting your search criteria!</p></div></div>}
      </div>
    </div>
  );
};

export default Profiles;