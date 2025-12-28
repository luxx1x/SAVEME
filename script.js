/* =========================================
   1. AUTHENTICATION LOGIC (Login & Signup)
   ========================================= */

// --- HANDLE SIGN UP ---
const signupForm = document.getElementById('signupForm');
const successModal = document.getElementById('successModal');

if (signupForm) {
    signupForm.addEventListener('submit', function(e) {
        e.preventDefault(); // Stop page reload

        const fullname = document.getElementById('fullname').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirm = document.getElementById('confirm_password').value;

        // Simple validation
        if (password !== confirm) {
            alert("Passwords do not match!");
            return;
        }

        // Get existing users or empty array
        const users = JSON.parse(localStorage.getItem('smartSaverUsers')) || [];

        // Check if email already exists
        if (users.some(user => user.email === email)) {
            alert("This email is already registered!");
            return;
        }

        // Save new user
        users.push({ fullname, email, password });
        localStorage.setItem('smartSaverUsers', JSON.stringify(users));

        // SHOW SUCCESS POPUP
        if (successModal) {
            successModal.style.display = "flex";
        } else {
            // Fallback if modal missing
            alert("Account created! Please log in.");
            window.location.href = 'index.html';
        }
    });
}

// Function to redirect from modal
function goToLogin() {
    window.location.href = 'index.html';
}


// --- HANDLE LOGIN ---
const loginForm = document.getElementById('loginForm');

if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        const users = JSON.parse(localStorage.getItem('smartSaverUsers')) || [];
        
        // Find user with matching email and password
        const validUser = users.find(user => user.email === email && user.password === password);

        if (validUser) {
            // Save the *Current* user so Dashboard knows who is logged in
            localStorage.setItem('currentUser', JSON.stringify(validUser));
            window.location.href = 'dashboard.html';
        } else {
            alert("Invalid email or password!");
        }
    });
}


/* =========================================
   2. DASHBOARD LOGIC
   ========================================= */

// Check if we are on dashboard
if (document.getElementById('goalsContainer')) {

    // A. CHECK SECURITY (Is user logged in?)
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));

    if (!currentUser) {
        alert("You must log in first!");
        window.location.href = 'index.html';
    } else {
        // Update welcome message if you have one, or just console log
        console.log("Logged in as: " + currentUser.fullname);
    }

    // B. SET UP STORAGE KEY (Unique per user)
    // We use 'goals_user@email.com' so every user has their own list
    const storageKey = `goals_${currentUser.email}`;

    // C. DOM Elements
    const goalsContainer = document.getElementById('goalsContainer');
    const modal = document.getElementById('addGoalModal');
    const openBtn = document.getElementById('openModalBtn');
    const closeBtn = document.getElementById('closeModalBtn');
    const goalForm = document.getElementById('goalForm');

    // D. MODAL LOGIC
    openBtn.onclick = () => modal.style.display = "flex";
    closeBtn.onclick = () => modal.style.display = "none";
    window.onclick = (event) => { if (event.target == modal) modal.style.display = "none"; };

    // E. LOAD GOALS
    let goals = JSON.parse(localStorage.getItem(storageKey)) || [];
    renderGoals();

    // F. CREATE GOAL
    goalForm.addEventListener('submit', function(e) {
        e.preventDefault(); 
        const name = document.getElementById('goalName').value;
        const target = parseFloat(document.getElementById('targetAmount').value);
        const current = parseFloat(document.getElementById('currentAmount').value);

        goals.push({ id: Date.now(), name, target, current });
        saveAndRender();
        
        goalForm.reset();
        modal.style.display = "none"; 
    });

    // G. HELPER FUNCTIONS
    function saveAndRender() {
        localStorage.setItem(storageKey, JSON.stringify(goals));
        renderGoals();
    }

    function renderGoals() {
        goalsContainer.innerHTML = ''; 
        if (goals.length === 0) {
            goalsContainer.innerHTML = `
                <div style="text-align:center; padding: 2rem; color:var(--text-muted);">
                    <p>Hi ${currentUser.fullname}! No goals yet. Click the button above.</p>
                </div>`;
            return;
        }

        goals.forEach(goal => {
            let percent = (goal.current / goal.target) * 100;
            if(percent > 100) percent = 100;

            const card = document.createElement('div');
            card.classList.add('goal-card');
            card.innerHTML = `
                <button class="btn-delete" onclick="deleteGoal(${goal.id})">&times;</button>
                <div class="goal-header">
                    <span class="goal-title">${goal.name}</span>
                    <span class="goal-amount">₱${goal.current.toLocaleString()} / ₱${goal.target.toLocaleString()}</span>
                </div>
                <div class="progress-container">
                    <div class="progress-bar" style="width: ${percent}%;"></div>
                </div>
                <div class="progress-text">${Math.round(percent)}% Completed</div>
                <div class="card-actions">
                    <button class="btn-action btn-deposit" onclick="addFunds(${goal.id})">+ Add Money</button>
                    <button class="btn-action btn-edit" onclick="editGoal(${goal.id})">✎ Edit</button>
                </div>
            `;
            goalsContainer.appendChild(card);
        });
    }

    // H. GLOBAL ACTIONS
    window.addFunds = function(id) {
        const amountStr = prompt("How much money do you want to add?");
        const amount = parseFloat(amountStr);
        if (!isNaN(amount) && amount > 0) {
            const goal = goals.find(g => g.id === id);
            goal.current += amount; 
            saveAndRender();
        }
    }

    window.editGoal = function(id) {
        const goal = goals.find(g => g.id === id);
        const newName = prompt("Edit Goal Name:", goal.name);
        if (newName) {
            goal.name = newName;
            saveAndRender();
        }
    }

    window.deleteGoal = function(id) {
        if(confirm('Delete this goal?')) {
            goals = goals.filter(goal => goal.id !== id);
            saveAndRender();
        }
    }
}

// LOGOUT
function logout() {
    localStorage.removeItem('currentUser'); // Forget who was logged in
    alert("You have been logged out!");
}
/* =========================================
   3. PASSWORD RECOVERY LOGIC (Forgot/Reset)
   ========================================= */

// --- A. HANDLE FORGOT PASSWORD PAGE ---
const forgotForm = document.getElementById('forgotForm');

if (forgotForm) {
    forgotForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const users = JSON.parse(localStorage.getItem('smartSaverUsers')) || [];

        // Check if email exists
        const userExists = users.some(user => user.email === email);

        if (userExists) {
            // Save the email temporarily so we know who to reset on the next page
            localStorage.setItem('resetEmail', email);
            
            // Simulate sending an email by redirecting to reset page
            alert("We found your account! Redirecting you to reset your password...");
            window.location.href = 'reset.html';
        } else {
            alert("No account found with this email address.");
        }
    });
}

// --- B. HANDLE RESET PASSWORD PAGE ---
const resetForm = document.getElementById('resetForm');

if (resetForm) {
    resetForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const newPass = document.getElementById('newPassword').value;
        const confirmPass = document.getElementById('confirmPassword').value;
        const targetEmail = localStorage.getItem('resetEmail');

        if (!targetEmail) {
            alert("Something went wrong. Please start over.");
            window.location.href = 'forgot.html';
            return;
        }

        if (newPass !== confirmPass) {
            alert("Passwords do not match!");
            return;
        }

        // Update the password in the database
        const users = JSON.parse(localStorage.getItem('smartSaverUsers')) || [];
        const userIndex = users.findIndex(user => user.email === targetEmail);

        if (userIndex !== -1) {
            users[userIndex].password = newPass; // Update password
            localStorage.setItem('smartSaverUsers', JSON.stringify(users)); // Save back to storage
            
            // Clean up
            localStorage.removeItem('resetEmail');

            alert("Password updated successfully! Please log in.");
            window.location.href = 'index.html';
        } else {
            alert("User not found.");
        }
    });
}