const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const connection = require('./db');

const app = express();

app.use(cors());
app.use(express.json());

// Use a strong secret from an environment variable before deployment.
const JWT_SECRET = process.env.JWT_SECRET || 'foodconnect-local-development-secret';

// Home route
app.get('/', (req, res) => {
    res.send('FoodConnect Backend is Running!');
});

// Test database
app.get('/test-db', (req, res) => {
    connection.query('SELECT 1', (error) => {
        if (error) {
            res.status(500).send('Database connection failed');
        } else {
            res.send('MySQL Database Connected Successfully!');
        }
    });
});

// Register route

// Register route
app.post('/api/register', async (req, res) => {
    console.log('REGISTER API CALLED!');

    const { name, email, phone, password, role } = req.body;

    if (!name || !email || !password || !role) {
        return res.status(400).json({
            message: 'Please provide all required fields.'
        });
    }

    if (!['restaurant', 'ngo', 'volunteer'].includes(role)) {
        return res.status(400).json({
            message: 'Invalid role.'
        });
    }

    if (password.length < 6) {
        return res.status(400).json({
            message: 'Password must contain at least 6 characters.'
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10);

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone ? phone.trim() : null;

        connection.beginTransaction((error) => {
            if (error) {
                return res.status(500).json({
                    message: 'Registration failed.'
                });
            }

            let profileTable;
            let profileColumns;
            let profileValues;
            let profileIdColumn;

            if (role === 'restaurant') {
                profileTable = 'Restaurant';
                profileColumns = 'Restaurant_Name, Owner_Name, Phone, Email';
                profileValues = [
                    cleanName,
                    cleanName,
                    cleanPhone,
                    cleanEmail
                ];
                profileIdColumn = 'Restaurant_ID';

            } else if (role === 'ngo') {
                profileTable = 'NGO';
                profileColumns = 'NGO_Name, Contact_Person, Phone, Email';
                profileValues = [
                    cleanName,
                    cleanName,
                    cleanPhone,
                    cleanEmail
                ];
                profileIdColumn = 'NGO_ID';

            } else {
                profileTable = 'Volunteer';
                profileColumns = 'Volunteer_Name, Phone, Email';
                profileValues = [
                    cleanName,
                    cleanPhone,
                    cleanEmail
                ];
                profileIdColumn = 'Volunteer_ID';
            }

            const placeholders = profileValues.map(() => '?').join(', ');

            // First create the profile
            connection.query(
                `INSERT INTO ${profileTable} (${profileColumns})
                 VALUES (${placeholders})`,
                profileValues,
                (error, profileResult) => {

                    if (error) {
                        console.log('PROFILE INSERT ERROR:', error);

                        return connection.rollback(() => {
                            res.status(500).json({
                                message: error.code === 'ER_DUP_ENTRY'
                                    ? 'This email or phone number is already registered.'
                                    : 'Could not create profile.'
                            });
                        });
                    }

                    const profileId = profileResult.insertId;

                    // Prepare the correct profile ID
                    const restaurantId = role === 'restaurant' ? profileId : null;
                    const ngoId = role === 'ngo' ? profileId : null;
                    const volunteerId = role === 'volunteer' ? profileId : null;

                    // Now create the user with the profile ID
                    connection.query(
                        `INSERT INTO Users
                        (Full_Name, Email, Password_Hash, Role,
                         Restaurant_ID, NGO_ID, Volunteer_ID)
                         VALUES (?, ?, ?, ?, ?, ?, ?)`,
                        [
                            cleanName,
                            cleanEmail,
                            passwordHash,
                            role,
                            restaurantId,
                            ngoId,
                            volunteerId
                        ],
                        (error) => {

                            if (error) {
                                console.log('USER INSERT ERROR:', error);

                                return connection.rollback(() => {
                                    res.status(500).json({
                                        message: error.code === 'ER_DUP_ENTRY'
                                            ? 'This email is already registered.'
                                            : 'Could not create user account.'
                                    });
                                });
                            }

                            // Save both records
                            connection.commit((error) => {
                                if (error) {
                                    return connection.rollback(() => {
                                        res.status(500).json({
                                            message: 'Registration could not be completed.'
                                        });
                                    });
                                }

                                res.status(201).json({
                                    message: 'Account created successfully!'
                                });
                            });
                        }
                    );
                }
            );
        });

    } catch (error) {
        console.log('REGISTRATION ERROR:', error);

        res.status(500).json({
            message: 'Server error during registration.'
        });
    }
});

// Login route
app.post('/api/login', (req, res) => {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
        return res.status(400).json({
            message: 'Please enter email, password and role.'
        });
    }

    connection.query(
        'SELECT * FROM Users WHERE Email = ? AND Role = ? AND Is_Active = 1',
        [email.trim().toLowerCase(), role],
        async (error, results) => {
            if (error) {
                return res.status(500).json({
                    message: 'Login failed.'
                });
            }

            if (results.length === 0) {
                return res.status(401).json({
                    message: 'Invalid email or password.'
                });
            }

            const user = results[0];

            const validPassword = await bcrypt.compare(
                password,
                user.Password_Hash
            );

            if (!validPassword) {
                return res.status(401).json({
                    message: 'Invalid email or password.'
                });
            }

            const token = jwt.sign(
                {
                    userId: user.User_ID,
                    role: user.Role
                },
                JWT_SECRET,
                { expiresIn: '1d' }
            );

            res.json({
                message: 'Login successful!',
                token,
                role: user.Role,
                name: user.Full_Name
            });
        }
    );
});




// Start server
app.listen(5000, () => {
    console.log('Server running on port 5000');
});
