// js/auth.js

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');
    const loginBtn = document.getElementById('loginBtn');
    const btnText = document.getElementById('btnText');
    const loader = document.getElementById('loader');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            // Show loader
            btnText.style.display = 'none';
            loader.style.display = 'block';
            errorMessage.style.display = 'none';
            
            try {
                const response = await fetch('api/auth/login.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password })
                });
                
                const result = await response.json();
                
                if (response.ok) {
                    // Redirect to dashboard
                    window.location.href = 'index.html';
                } else {
                    errorMessage.textContent = result.message || result.error || 'Login failed';
                    if (result.detail) {
                        console.error('Server detail:', result.detail);
                    }
                    errorMessage.style.display = 'block';
                }
            } catch (error) {
                console.error('Error during login:', error);
                errorMessage.textContent = 'Network error. Please try again.';
                errorMessage.style.display = 'block';
            } finally {
                // Hide loader
                btnText.style.display = 'block';
                loader.style.display = 'none';
            }
        });
    }
});

// Helper function to check session and redirect if not logged in
async function checkSession() {
    try {
        const response = await fetch('api/auth/session.php');
        const data = await response.json();
        
        if (!data.isLoggedIn && !window.location.pathname.endsWith('login.html')) {
            window.location.href = 'login.html';
        } else if (data.isLoggedIn) {
            if (window.location.pathname.endsWith('login.html')) {
                window.location.href = 'index.html';
            } else {
                updateUIWithUserData(data.user);
            }
        }
    } catch (error) {
        console.error('Error checking session:', error);
    }
}

function updateUIWithUserData(user) {
    const userNameElements = document.querySelectorAll('.user-name');
    userNameElements.forEach(el => el.textContent = user.name);
    
    const userRoleElements = document.querySelectorAll('.user-role');
    userRoleElements.forEach(el => el.textContent = '@' + user.username);

    const avatarImages = document.querySelectorAll('.avatar');
    avatarImages.forEach(img => {
        img.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=4f46e5&color=fff`;
    });

    // Handle Pengaturan Sistem menu visibility
    const settingMenu = document.querySelector('a[data-target="view-pengaturan"]');
    if (settingMenu) {
        if (user.type !== 'admin') {
            settingMenu.parentElement.style.display = 'none';
        } else {
            settingMenu.parentElement.style.display = 'block';
        }
    }
}

// Function to logout
async function logout() {
    try {
        await fetch('api/auth/logout.php');
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Error during logout:', error);
    }
}
