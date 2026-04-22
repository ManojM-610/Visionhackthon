import React, { useState, useEffect } from 'react';
import { MapComponent } from '../components/MapComponent';
import { useSocket } from '../context/SocketContext';
import { AlertCircle, CheckCircle2, UserCircle2 } from 'lucide-react';
import { db } from '../config/firebase';
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore';

export const Dashboard = () => {
    const { isConnected } = useSocket();
    const [activeTab, setActiveTab] = useState<'MAP' | 'DOCTORS'>('MAP');
    const [selectedTask, setSelectedTask] = useState<any>(null);
    const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
    const [tasks, setTasks] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);

    useEffect(() => {
        // Listen to Tasks
        const unsubscribeTasks = onSnapshot(collection(db, 'Tasks'), (snapshot) => {
            const taskData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            setTasks(taskData);
            
            // Update selected task if it changed
            if (selectedTask) {
                const updated = taskData.find(t => t.id === selectedTask.id);
                if (updated) setSelectedTask(updated);
            }
        });

        // Listen to Users (for map markers)
        const unsubscribeUsers = onSnapshot(collection(db, 'Users'), (snapshot) => {
            const userData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            setUsers(userData);
        });

        return () => {
            unsubscribeTasks();
            unsubscribeUsers();
        };
    }, [selectedTask]);

    const handleVerifyDoctor = async (doctorId: string, approved: boolean) => {
        try {
            const userRef = doc(db, 'Users', doctorId);
            await updateDoc(userRef, {
                status: approved ? 'VERIFIED' : 'REJECTED',
                verified_at: new Date().toISOString()
            });
            setSelectedDoctor(null);
        } catch (err) {
            console.error("Doctor verification error:", err);
        }
    };

    const pendingDoctors = users.filter(u => u.role === 'DOCTOR' && u.status === 'PENDING_VERIFICATION');

    return (
        <div className="flex h-screen bg-gray-100 overflow-hidden">
            {/* Main Content Area (Map) */}
            <div className="flex-1 relative">
                {/* Header Overlay */}
                <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-center bg-white shadow-lg rounded-xl p-4 opacity-90 backdrop-blur-md">
                    <div className="flex items-center space-x-6">
                        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-teal-400 bg-clip-text text-transparent drop-shadow-sm">ReliefAI Dashboard</h1>
                        <div className="flex bg-gray-100 p-1 rounded-lg">
                            <button 
                                onClick={() => setActiveTab('MAP')}
                                className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${activeTab === 'MAP' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                Live Map
                            </button>
                            <button 
                                onClick={() => setActiveTab('DOCTORS')}
                                className={`px-4 py-1.5 rounded-md text-sm font-medium transition flex items-center ${activeTab === 'DOCTORS' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                Verify Doctors
                                {pendingDoctors.length > 0 && (
                                    <span className="ml-2 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{pendingDoctors.length}</span>
                                )}
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                        <span className="text-sm font-medium text-gray-600">{isConnected ? 'Live Sync Active' : 'Connecting...'}</span>
                    </div>
                </div>

                {/* Main Tab Content */}
                <div className="h-full w-full pt-20">
                    {activeTab === 'MAP' ? (
                        <MapComponent tasks={tasks} users={users} onTaskSelect={(task) => setSelectedTask(task)} />
                    ) : (
                        <div className="p-8 h-full overflow-y-auto">
                            <div className="max-w-4xl mx-auto">
                                <h2 className="text-xl font-bold mb-6">Pending Doctor Verifications</h2>
                                {pendingDoctors.length === 0 ? (
                                    <div className="bg-white p-12 rounded-2xl text-center border-2 border-dashed border-gray-200">
                                        <p className="text-gray-500">No pending verification requests.</p>
                                    </div>
                                ) : (
                                    <div className="grid gap-4">
                                        {pendingDoctors.map(doctor => (
                                            <div 
                                                key={doctor.id} 
                                                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between"
                                            >
                                                <div className="flex items-center space-x-4">
                                                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                                                        {doctor.name?.[0] || 'D'}
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold">{doctor.name || 'Anonymous Doctor'}</h3>
                                                        <p className="text-sm text-gray-500">{doctor.specialization || 'General Practice'} • {doctor.email}</p>
                                                    </div>
                                                </div>
                                                <button 
                                                    onClick={() => setSelectedDoctor(doctor)}
                                                    className="bg-blue-50 text-blue-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-100 transition"
                                                >
                                                    Review Application
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Side Panel (Shared for Tasks and Doctor Review) */}
            <div className={`w-96 bg-white shadow-2xl transition-transform duration-300 ease-in-out border-l border-gray-200 overflow-y-auto ${selectedTask || selectedDoctor ? 'translate-x-0' : 'translate-x-full hidden'}`}>
                {selectedDoctor && (
                    <div className="p-6 h-full flex flex-col">
                        <div className="flex justify-between items-start mb-6">
                            <h2 className="text-xl font-bold text-gray-800">Doctor Verification</h2>
                            <button onClick={() => setSelectedDoctor(null)} className="text-gray-400 hover:text-gray-600">✕</button>
                        </div>
                        
                        <div className="space-y-6 flex-1">
                            <div className="text-center">
                                <img 
                                    src={selectedDoctor.profile_image || 'https://via.placeholder.com/150'} 
                                    className="w-24 h-24 rounded-full mx-auto mb-4 border-2 border-blue-500" 
                                    alt="Profile"
                                />
                                <h3 className="text-lg font-bold">{selectedDoctor.name}</h3>
                                <p className="text-sm text-gray-500">{selectedDoctor.specialization}</p>
                            </div>

                            <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                                <div>
                                    <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">License Number</p>
                                    <p className="font-medium">{selectedDoctor.license_number || 'N/A'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Verification Document</p>
                                    {selectedDoctor.verification_doc ? (
                                        <img src={selectedDoctor.verification_doc} className="mt-2 rounded-lg w-full border" alt="License" />
                                    ) : (
                                        <p className="text-sm italic text-gray-400">No document uploaded</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 border-t flex space-x-3">
                            <button 
                                onClick={() => handleVerifyDoctor(selectedDoctor.id, true)}
                                className="flex-1 bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition"
                            >
                                Approve
                            </button>
                            <button 
                                onClick={() => handleVerifyDoctor(selectedDoctor.id, false)}
                                className="flex-1 bg-red-50 text-red-600 border border-red-200 py-3 rounded-xl font-bold hover:bg-red-100 transition"
                            >
                                Reject
                            </button>
                        </div>
                    </div>
                )}
                {selectedTask && (
                    <div className="p-6 h-full flex flex-col">
                        <div className="flex justify-between items-start mb-6">
                            <h2 className="text-xl font-bold text-gray-800">Task Details</h2>
                            <button onClick={() => setSelectedTask(null)} className="text-gray-400 hover:text-gray-600">
                                <span className="sr-only">Close</span>
                                ✕
                            </button>
                        </div>

                        <div className="space-y-6 flex-1">
                            {/* Status Banner */}
                            <div className={`p-4 rounded-xl flex items-center space-x-3 ${selectedTask.type === 'MEDICAL' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
                                <AlertCircle className="w-6 h-6" />
                                <div>
                                    <p className="font-semibold">{selectedTask.type === 'MEDICAL' ? 'Medical Emergency' : 'Infrastructure Issue'}</p>
                                    <p className="text-sm opacity-80">Priority: {selectedTask.priority.toUpperCase()}</p>
                                </div>
                            </div>

                            {/* Info Section */}
                             <div className="bg-gray-50 p-4 rounded-xl space-y-2 text-sm text-gray-600">
                                <p><strong>Status:</strong> <span className="text-gray-900 bg-gray-200 px-2 py-1 rounded-md text-xs">{selectedTask.status}</span></p>
                                <p><strong>Category:</strong> {selectedTask.category}</p>
                                <p><strong>Location:</strong> {selectedTask.location.lat.toFixed(4)}, {selectedTask.location.lng.toFixed(4)}</p>
                                {selectedTask.image_url && (
                                    <div className="mt-4">
                                        <p className="mb-2 font-semibold">Incident Photo (Before):</p>
                                        <img src={selectedTask.image_url} alt="Incident" className="rounded-lg w-full h-48 object-cover border border-gray-200" />
                                    </div>
                                )}
                            </div>

                            {/* Assigned User Section */}
                            {selectedTask.status === 'ASSIGNED' && (
                                <div className="border border-gray-200 rounded-xl p-4">
                                    <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3 tracking-wider">Assigned Responder</h3>
                                    <div className="flex items-center space-x-3">
                                        <UserCircle2 className="w-10 h-10 text-gray-400" />
                                        <div>
                                            <p className="font-medium text-gray-900">Dr. Smith</p>
                                            <p className="text-xs text-gray-500">En route • 2 mins away</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Verification Section (Mock for UI purposes) */}
                            {selectedTask.status === 'COMPLETED' && (
                                <div className="border border-green-200 bg-green-50 rounded-xl p-4 text-green-800">
                                    <div className="flex items-center space-x-2 mb-2">
                                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                                        <h3 className="font-semibold text-green-900">Verification Required</h3>
                                    </div>
                                     <p className="text-xs mb-3">Responder has submitted proof of completion.</p>
                                    {selectedTask.proof_image_url && (
                                        <div className="mb-4">
                                            <img src={selectedTask.proof_image_url} alt="Proof" className="rounded-lg w-full h-48 object-cover border border-green-200" />
                                        </div>
                                    )}
                                    <div className="flex space-x-2">
                                        <button onClick={() => handleVerify(selectedTask.id, true)} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition">Approve</button>
                                        <button onClick={() => handleVerify(selectedTask.id, false)} className="flex-1 bg-white text-green-600 border border-green-600 py-2 rounded-lg text-sm font-medium hover:bg-green-50 transition">Reject</button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="pt-6 border-t border-gray-100 mt-auto">
                            <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl shadow-md transition-all active:scale-95">
                                Reassign Task
                            </button>
                            <button className="w-full mt-3 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-3 rounded-xl shadow-sm transition-all active:scale-95">
                                Escalate Issue
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
