import React, { useEffect, useState } from 'react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';
import { useSocket } from '../context/SocketContext';

const containerStyle = {
  width: '100%',
  height: '100%'
};

const center = {
  lat: 28.7041,
  lng: 77.1025 // Default fallback (New Delhi)
};

interface MapComponentProps {
  tasks: any[];
  users: any[];
  onTaskSelect: (task: any) => void;
}

export const MapComponent: React.FC<MapComponentProps> = ({ tasks, users, onTaskSelect }) => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  });

  const { socket } = useSocket();
  const [liveUsers, setLiveUsers] = useState<any[]>(users);

  useEffect(() => {
    if (socket) {
      socket.on('user_location_update', (data) => {
        setLiveUsers((prev) => {
          const exists = prev.find(u => u.id === data.id);
          if (exists) {
            return prev.map(u => u.id === data.id ? { ...u, location: data.location } : u);
          }
          return [...prev, data];
        });
      });
    }
    return () => {
      if (socket) {
        socket.off('user_location_update');
      }
    };
  }, [socket]);

  // Sync initial users prop
  useEffect(() => {
    setLiveUsers(users);
  }, [users]);

  return isLoaded ? (
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={11}
      >
        {/* Render Tasks */}
        {tasks.map(task => (
          <Marker 
            key={task.id} 
            position={{ lat: task.location.lat, lng: task.location.lng }}
            icon={task.type === 'MEDICAL' ? 'http://maps.google.com/mapfiles/ms/icons/red-dot.png' : 'http://maps.google.com/mapfiles/ms/icons/orange-dot.png'}
            onClick={() => onTaskSelect(task)}
          />
        ))}

        {/* Render Live Users */}
        {liveUsers.map(user => (
          <Marker 
            key={user.id} 
            position={{ lat: user.location.lat, lng: user.location.lng }}
            icon={user.role === 'DOCTOR' ? 'http://maps.google.com/mapfiles/ms/icons/green-dot.png' : 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png'}
            title={user.name}
          />
        ))}
      </GoogleMap>
  ) : <></>
}
