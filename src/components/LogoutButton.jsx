import Button from './Button';

function LogoutButton() {
  const handleLogout = () => {
    // Clear both token and auth data
    localStorage.removeItem('token');
    localStorage.removeItem('auth');
    
    // Redirect to login page
    window.location.href = '/login';
  };

  return (
    <Button
      text="Logout"
      onClick={handleLogout}
      className="text-sm px-3 py-1"
      type="outline"
    />
  );
}

export default LogoutButton;