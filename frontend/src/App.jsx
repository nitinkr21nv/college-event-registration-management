import React, { useState, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { api } from './api/client';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/Toast';
import { EventDetailModal } from './components/EventDetailModal';
import { TicketModal } from './components/TicketModal';
import { CertificateModal } from './components/CertificateModal';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { BrowseEventsPage } from './pages/BrowseEventsPage';
import { MyRegistrationsPage } from './pages/MyRegistrationsPage';
import { CalendarPage } from './pages/CalendarPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { OrganizerDashboardPage } from './pages/OrganizerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function PortalApp() {
  const { user, stats, loading, logout, refreshMe, setUser } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [ticketState, setTicketState] = useState(null);
  const [certReg, setCertReg] = useState(null);

  const addToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerRefresh = useCallback(async () => {
    setRefreshTrigger((n) => n + 1);
    await refreshMe();
  }, [refreshMe]);

  const handleRegister = async (event) => {
    setActionLoadingId(event._id);
    try {
      const res = await api.registerForEvent(event._id);
      addToast(`Seat confirmed for "${event.title}"! Ticket: ${res.registration.ticketCode}`, 'success');
      await triggerRefresh();
    } catch (err) {
      addToast(err.message || 'Could not register for event', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelRegistration = async (regId) => {
    try {
      await api.cancelRegistration(regId);
      addToast('Registration cancelled and seat released.', 'info');
      await triggerRefresh();
    } catch (err) {
      addToast(err.message || 'Could not cancel registration', 'error');
    }
  };

  const handleViewTicket = (event, registration = null) => {
    setTicketState({
      event,
      registration: registration || event?.userRegistration,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Loading Mohandas Event System...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthPage onToast={addToast} />
        <ToastContainer toasts={toasts} removeToast={removeToast} />
      </>
    );
  }

  return (
    <>
      <Layout
        user={user}
        stats={stats}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={() => {
          logout();
          setActiveTab('dashboard');
          addToast('Signed out successfully.', 'info');
        }}
        globalSearch={globalSearch}
        onGlobalSearch={setGlobalSearch}
      >
        {activeTab === 'dashboard' && (
          <DashboardPage
            user={user}
            stats={stats}
            onNavigate={setActiveTab}
            onSelectEvent={setSelectedEvent}
            onRegister={handleRegister}
            onViewTicket={handleViewTicket}
            actionLoadingId={actionLoadingId}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'browse' && (
          <BrowseEventsPage
            user={user}
            globalSearch={globalSearch}
            onSelectEvent={setSelectedEvent}
            onRegister={handleRegister}
            onViewTicket={handleViewTicket}
            actionLoadingId={actionLoadingId}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'registrations' && (
          <MyRegistrationsPage
            onSelectEvent={setSelectedEvent}
            onViewTicket={handleViewTicket}
            onViewCertificate={setCertReg}
            onCancelRegistration={handleCancelRegistration}
            onToast={addToast}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarPage
            onSelectEvent={setSelectedEvent}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'certificates' && (
          <CertificatesPage
            stats={stats}
            onViewCertificate={setCertReg}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'notifications' && (
          <NotificationsPage onStatsRefresh={refreshMe} onToast={addToast} />
        )}

        {activeTab === 'profile' && (
          <ProfilePage user={user} onUserUpdate={setUser} onToast={addToast} />
        )}

        {activeTab === 'organizer' && (user.role === 'organizer' || user.role === 'admin') && (
          <OrganizerDashboardPage
            user={user}
            onToast={addToast}
            onGlobalRefresh={triggerRefresh}
          />
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <AdminDashboardPage currentUser={user} onToast={addToast} />
        )}
      </Layout>

      {selectedEvent && (
        <EventDetailModal
          eventId={selectedEvent._id}
          initialEvent={selectedEvent}
          userRole={user.role}
          onClose={() => setSelectedEvent(null)}
          onRegister={handleRegister}
          onCancelRegistration={handleCancelRegistration}
          onViewTicket={(ev) => handleViewTicket(ev)}
        />
      )}

      {ticketState && (
        <TicketModal
          event={ticketState.event}
          registration={ticketState.registration}
          user={user}
          onClose={() => setTicketState(null)}
        />
      )}

      {certReg && (
        <CertificateModal
          registration={certReg}
          user={user}
          onClose={() => setCertReg(null)}
        />
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PortalApp />
    </AuthProvider>
  );
}
