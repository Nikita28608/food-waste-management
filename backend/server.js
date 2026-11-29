require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const connection = require('./db');

const app = express();

// Verify user login
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Access denied. Please login.'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired token.'
        });
    }
}

// Check user role

function verifyRole(allowedRole) {
    return (req, res, next) => {
        if (!req.user || req.user.role !== allowedRole) {
            return res.status(403).json({
                message: 'Access denied. You do not have permission.'
            });
        }

        next();
    };
}


app.use(cors());
app.use(express.json());



// Use a strong secret from an environment variable before deployment.
const JWT_SECRET = process.env.JWT_SECRET;

// Home route
app.get('/', (req, res) => {
    res.send('FoodConnect Backend is Running!');
});

// Test database
app.get('/test-db', (req, res) => {
    connection.query('SELECT 1', (error) => {
        if (error) {
            console.error('DB test failed:', error.code, error.message);

    res.status(500).json({
        message: 'Database connection failed'
    });
        } else {
            res.send('MySQL Database Connected Successfully!');
        }
    });
});

// Register route
app.post('/api/register', async (req, res) => {
    console.log('REGISTER API CALLED!');

   const { name, organizationName, email, phone, city, password, role } = req.body;

   if (!name || !email || !phone || !phone.trim() || !password || !role) {
    return res.status(400).json({
        message: 'Please fill in all required fields.'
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
        const cleanOrganizationName = organizationName ? organizationName.trim() : null;
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone ? phone.trim() : null;

        if (!/^\d{10}$/.test(cleanPhone)) {
    return res.status(400).json({
        message: 'Please enter a valid 10-digit Indian mobile number.'
    });
}
        const cleanCity = city ? city.trim() : null;

       if (role !== 'admin' && !cleanCity) {
    return res.status(400).json({
        message: 'City is required.'
    });
}

if ((role === 'restaurant' || role === 'ngo') && !cleanOrganizationName) {
    return res.status(400).json({
        message: role === 'restaurant'
            ? 'Restaurant name is required.'
            : 'Organization name is required.'
    });
}

        
connection.getConnection((connectionError, dbConnection) => {
    if (connectionError) {
        console.log('DATABASE CONNECTION ERROR:', connectionError);
        return res.status(500).json({
            message: 'Registration failed.'
        });
    }

    dbConnection.beginTransaction((error) => {
        if (error) {
            dbConnection.release();
            return res.status(500).json({
                message: 'Registration failed.'
            });
        }

        let profileTable;
        let profileColumns;
        let profileValues;

        if (role === 'restaurant') {
            profileTable = 'Restaurant';
            profileColumns = 'Restaurant_Name, Owner_Name, Phone, Email, City';
            profileValues = [
                cleanOrganizationName,
                cleanName,
                cleanPhone,
                cleanEmail,
                cleanCity
            ];

        } else if (role === 'ngo') {
            profileTable = 'NGO';
            profileColumns = 'NGO_Name, Contact_Person, Phone, Email, City';
            profileValues = [
                cleanOrganizationName,
                cleanName,
                cleanPhone,
                cleanEmail,
                cleanCity
            ];

        } else {
            profileTable = 'Volunteer';
            profileColumns = 'Volunteer_Name, Phone, Email, City';
            profileValues = [
                cleanName,
                cleanPhone,
                cleanEmail,
                cleanCity
            ];
        }

        const placeholders = profileValues.map(() => '?').join(', ');

        dbConnection.query(
            `INSERT INTO ${profileTable} (${profileColumns})
             VALUES (${placeholders})`,
            profileValues,
            (error, profileResult) => {

                if (error) {
                    console.log('PROFILE INSERT ERROR:', error);

                    return dbConnection.rollback(() => {
                        dbConnection.release();

                        res.status(500).json({
                            message: error.code === 'ER_DUP_ENTRY'
                                ? 'This email or phone number is already registered.'
                                : 'Could not create profile.'
                        });
                    });
                }

                const profileId = profileResult.insertId;

                const restaurantId = role === 'restaurant' ? profileId : null;
                const ngoId = role === 'ngo' ? profileId : null;
                const volunteerId = role === 'volunteer' ? profileId : null;

                dbConnection.query(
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

                            return dbConnection.rollback(() => {
                                dbConnection.release();

                                res.status(500).json({
                                    message: error.code === 'ER_DUP_ENTRY'
                                        ? 'This email is already registered.'
                                        : 'Could not create user account.'
                                });
                            });
                        }

                        dbConnection.commit((error) => {
                            if (error) {
                                return dbConnection.rollback(() => {
                                    dbConnection.release();

                                    res.status(500).json({
                                        message: 'Registration could not be completed.'
                                    });
                                });
                            }

                            dbConnection.release();

                            res.status(201).json({
                                message: 'Account created successfully!'
                            });
                        });
                    }
                );
            }
        );
    });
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
        'SELECT * FROM Users WHERE Email = ? AND Role = ?',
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

            console.log('Password valid:', validPassword);

            if (!validPassword) {
                return res.status(401).json({
                    message: 'Invalid email or password.'
                });
            }

            if (Number(user.Is_Active) !== 1) {
    return res.status(403).json({
        message: 'Your account is inactive. Please contact the Admin.'
    });
}

            const token = jwt.sign(
    {
        userId: user.User_ID,
        role: user.Role,
        restaurantId: user.Restaurant_ID,
        ngoId: user.NGO_ID,
        volunteerId: user.Volunteer_ID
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

// Get donations for the logged-in restaurant
app.get(
    '/api/restaurant/donations',
    verifyToken,
    verifyRole('restaurant'),
    (req, res) => {

        connection.query(
            `SELECT * FROM Food_Donation
             WHERE Restaurant_ID = ?
             ORDER BY Donation_Date DESC`,
            [req.user.restaurantId],
            (error, results) => {
                if (error) {
                    return res.status(500).json({
                        message: 'Could not fetch donations.'
                    });
                }

                res.json(results);
            }
        );
    }
);


// Get profile details for the logged-in restaurant
app.get(
    '/api/restaurant/profile',
    verifyToken,
    verifyRole('restaurant'),
    (req, res) => {

        connection.query(
            `SELECT Restaurant_Name, Owner_Name, Phone, Email, City
             FROM Restaurant
             WHERE Restaurant_ID = ?`,
            [req.user.restaurantId],
            (error, results) => {
                if (error) {
                    return res.status(500).json({
                        message: 'Could not fetch restaurant profile.'
                    });
                }

                if (results.length === 0) {
                    return res.status(404).json({
                        message: 'Restaurant profile not found.'
                    });
                }

                res.json(results[0]);
            }
        );
    }
);

// Add donation to database
app.post(
    '/api/restaurant/donations',
    verifyToken,
    verifyRole('restaurant'),
    (req, res) => {

        const {
            foodName,
            foodType,
            quantity,
            unit,
            preparedTime,
            expiryTime
        } = req.body;

        console.log('DONATION RECEIVED:', req.body);

        if (
            !foodName ||
            !quantity ||
            Number(quantity) <= 0 ||
            !preparedTime ||
            !expiryTime
        ) {
            return res.status(400).json({
                message: 'Please provide valid donation details.'
            });
        }

        if (new Date(expiryTime) <= new Date(preparedTime)) {
            return res.status(400).json({
                message: 'Expiry time must be after prepared time.'
            });
        }

        connection.query(
            `INSERT INTO Food_Donation
            (Restaurant_ID, Food_Name, Food_Type, Quantity, Unit,
             Prepared_Time, Expiry_Time, Status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Available')`,
            [
                req.user.restaurantId,
                foodName,
                foodType,
                quantity,
                unit,
                preparedTime,
                expiryTime
            ],
            (error, result) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not save donation.'
                    });
                }

                connection.query(
                    'SELECT * FROM Food_Donation WHERE Donation_ID = ?',
                    [result.insertId],
                    (selectError, rows) => {
                        if (selectError) {
                            return res.status(500).json({
                                message: 'Donation saved, but could not retrieve it.'
                            });
                        }

                        res.status(201).json(rows[0]);
                    }
                );
            }
        );
    }
);


app.get(
    '/api/ngo/available-food',
    verifyToken,
    verifyRole('ngo'),
    (req, res) => {
        connection.query(
            `SELECT
                Food_Donation.Donation_ID,
                Food_Donation.Food_Name,
                Food_Donation.Food_Type,
                Food_Donation.Quantity,
                Food_Donation.Unit,
                Food_Donation.Expiry_Time,
                Food_Donation.Status,
                Restaurant.Restaurant_Name,
                Restaurant.Address,
                Restaurant.City
             FROM Food_Donation
             INNER JOIN Restaurant
             ON Food_Donation.Restaurant_ID = Restaurant.Restaurant_ID
             WHERE Food_Donation.Status = 'Available'
             AND Food_Donation.Expiry_Time > NOW()
             ORDER BY Food_Donation.Donation_Date DESC`,
            (error, results) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not fetch available food.'
                    });
                }

                res.json(results);
            }
        );
    }
);


app.get(
    '/api/ngo/profile',
    verifyToken,
    verifyRole('ngo'),
    (req, res) => {

        connection.query(
            `SELECT NGO_Name, Contact_Person, Phone, Email, City
             FROM NGO
             WHERE NGO_ID = ?`,
            [req.user.ngoId],
            (error, results) => {
                if (error) {
                    return res.status(500).json({
                        message: 'Could not fetch NGO profile.'
                    });
                }

                if (results.length === 0) {
                    return res.status(404).json({
                        message: 'NGO profile not found.'
                    });
                }

                res.json(results[0]);
            }
        );
    }
);

app.post(
    '/api/ngo/requests',
    verifyToken,
    verifyRole('ngo'),
    (req, res) => {
        const { donationId, requestedQuantity } = req.body;

        if (
            !donationId ||
            !requestedQuantity ||
            Number(requestedQuantity) <= 0
        ) {
            return res.status(400).json({
                message: 'Please provide a valid donation and quantity.'
            });
        }

        connection.query(
            `SELECT Quantity FROM Food_Donation
             WHERE Donation_ID = ?
             AND Status = 'Available'
             AND Expiry_Time > NOW()`,
            [donationId],
            (error, results) => {
                if (error) {
                    return res.status(500).json({
                        message: 'Could not check donation.'
                    });
                }

                if (results.length === 0) {
                    return res.status(404).json({
                        message: 'This donation is no longer available.'
                    });
                }

                if (Number(requestedQuantity) > Number(results[0].Quantity)) {
                    return res.status(400).json({
                        message: 'Requested quantity exceeds available food.'
                    });
                }

                connection.query(
                    `INSERT INTO NGO_Request
                    (NGO_ID, Donation_ID, Requested_Quantity)
                    VALUES (?, ?, ?)`,
                    [
                        req.user.ngoId,
                        donationId,
                        requestedQuantity
                    ],
                    (insertError, result) => {
                        if (insertError) {
                            console.log(insertError);
                            return res.status(500).json({
                                message: 'Could not save request.'
                            });
                        }

                        res.status(201).json({
                            message: 'Food request submitted successfully!',
                            requestId: result.insertId
                        });
                    }
                );
            }
        );
    }
);


app.get(
    '/api/ngo/requests',
    verifyToken,
    verifyRole('ngo'),
    (req, res) => {
        connection.query(
            `SELECT
                NGO_Request.Request_ID,
                NGO_Request.Donation_ID,
                NGO_Request.Requested_Quantity,
                NGO_Request.Request_Date,
                NGO_Request.Status,
                Food_Donation.Food_Name,
                Restaurant.Restaurant_Name
             FROM NGO_Request
             INNER JOIN Food_Donation
             ON NGO_Request.Donation_ID = Food_Donation.Donation_ID
             INNER JOIN Restaurant
             ON Food_Donation.Restaurant_ID = Restaurant.Restaurant_ID
             WHERE NGO_Request.NGO_ID = ?
             ORDER BY NGO_Request.Request_Date DESC`,
            [req.user.ngoId],
            (error, results) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not fetch NGO requests.'
                    });
                }

                res.json(results);
            }
        );
    }
);

// GET all users for Admin Dashboard
app.get(
    '/api/admin/users',
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        connection.query(
            `SELECT
    Users.User_ID,
    Users.Full_Name,
    Users.Email,
    Users.Role,
    Users.Is_Active,
    CASE
        WHEN Users.Role = 'Volunteer' THEN Volunteer.City
        WHEN Users.Role = 'Restaurant' THEN Restaurant.City
        WHEN Users.Role = 'NGO' THEN NGO.City
        ELSE NULL
    END AS City
FROM Users
LEFT JOIN Volunteer
    ON Users.Volunteer_ID = Volunteer.Volunteer_ID
LEFT JOIN Restaurant
    ON Users.Restaurant_ID = Restaurant.Restaurant_ID
LEFT JOIN NGO
    ON Users.NGO_ID = NGO.NGO_ID
ORDER BY Users.Created_At DESC`,
            (error, results) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not fetch users.'
                    });
                }

                res.json(results);
            }
        );
    }
);

// UPDATE user active status
app.put(
    '/api/admin/users/:id/status',
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        const userId = Number(req.params.id);
        const { isActive } = req.body;

        if (!Number.isInteger(userId) || userId <= 0 ||
            ![0, 1].includes(isActive)) {
            return res.status(400).json({
                message: 'Invalid user or status.'
            });
        }

        if (userId === req.user.userId && isActive === 0) {
            return res.status(400).json({
                message: 'You cannot deactivate your own account.'
            });
        }

        connection.query(
            'UPDATE Users SET Is_Active = ? WHERE User_ID = ?',
            [isActive, userId],
            (error, result) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not update user status.'
                    });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: 'User not found.'
                    });
                }

                res.json({
                    message: 'User status updated successfully!'
                });
            }
        );
    }
);

// GET all donations for Admin Dashboard
app.get(
    '/api/admin/donations',
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        connection.query(
            `SELECT
                Food_Donation.Donation_ID,
                Food_Donation.Food_Name,
                Food_Donation.Food_Type,
                Food_Donation.Quantity,
                Food_Donation.Unit,
                Food_Donation.Donation_Date,
                Food_Donation.Status,
                Restaurant.Restaurant_Name
             FROM Food_Donation
             INNER JOIN Restaurant
             ON Food_Donation.Restaurant_ID = Restaurant.Restaurant_ID
             ORDER BY Food_Donation.Donation_Date DESC`,
            (error, results) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not fetch donations.'
                    });
                }

                res.json(results);
            }
        );
    }
);

// UPDATE donation status for Admin
app.put(
    '/api/admin/donations/:id/status',
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        const donationId = Number(req.params.id);
        const { status } = req.body;

        const allowedStatuses = [
            'Available',
            'Requested',
            'Accepted',
            'Delivered'
        ];

        if (
            !Number.isInteger(donationId) ||
            donationId <= 0 ||
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: 'Invalid donation or status.'
            });
        }

        connection.query(
            'UPDATE Food_Donation SET Status = ? WHERE Donation_ID = ?',
            [status, donationId],
            (error, result) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not update donation status.'
                    });
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: 'Donation not found.'
                    });
                }

                res.json({
                    message: 'Donation status updated successfully!'
                });
            }
        );
    }
);


app.get(
    '/api/admin/activity',
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        const query = `
            SELECT *
            FROM (
                SELECT
                    '◎' AS icon,
                    'New user registered' AS title,
                    CONCAT(Full_Name, ' - ', Role) AS detail,
                    Created_At AS event_date
                FROM Users

                UNION ALL

                SELECT
                    '＋' AS icon,
                    'New food donation listed' AS title,
                    CONCAT(Restaurant.Restaurant_Name, ' - ', Food_Donation.Food_Name) AS detail,
                    Food_Donation.Donation_Date AS event_date
                FROM Food_Donation
                INNER JOIN Restaurant
                ON Food_Donation.Restaurant_ID = Restaurant.Restaurant_ID

                UNION ALL

                SELECT
                    '↗' AS icon,
                    'NGO food request received' AS title,
                    CONCAT(NGO.NGO_Name, ' - ', Food_Donation.Food_Name) AS detail,
                    NGO_Request.Request_Date AS event_date
                FROM NGO_Request
                INNER JOIN NGO
                ON NGO_Request.NGO_ID = NGO.NGO_ID
                INNER JOIN Food_Donation
                ON NGO_Request.Donation_ID = Food_Donation.Donation_ID

                UNION ALL

                SELECT
                    '✓' AS icon,
                    'Food distribution recorded' AS title,
                    CONCAT(NGO.NGO_Name, ' - ', Food_Donation.Food_Name) AS detail,
                    Distribution.Distribution_Date AS event_date
                FROM Distribution
                INNER JOIN NGO
                ON Distribution.NGO_ID = NGO.NGO_ID
                INNER JOIN Food_Donation
                ON Distribution.Donation_ID = Food_Donation.Donation_ID
            ) AS activity
            ORDER BY event_date DESC
            LIMIT 20
        `;

        connection.query(query, (error, results) => {
            if (error) {
                console.log(error);
                return res.status(500).json({
                    message: 'Could not fetch recent activity.'
                });
            }

            res.json(results);
        });
    }
);

app.get('/api/admin/stats', verifyToken, verifyRole('admin'), (req, res) => {
    const query = `
        SELECT
            (SELECT COUNT(*) FROM Users) AS totalUsers,
            (SELECT COUNT(*) FROM Food_Donation) AS totalDonations,
            (SELECT COUNT(*) FROM NGO_Request) AS totalRequests,
            (SELECT COUNT(*) FROM Distribution) AS totalDistributions
    `;

    connection.query(query, (error, results) => {
        if (error) {
            console.log(error);
            return res.status(500).json({ message: 'Could not fetch statistics.' });
        }

        res.json(results[0]);
    });
});


app.get(
    '/api/volunteer/assignments',
    verifyToken,
    verifyRole('volunteer'),
    (req, res) => {
        const query = `
            SELECT
                Volunteer_Assignment.Assignment_ID,
                Volunteer_Assignment.Status,
                Volunteer_Assignment.Pickup_Time,
                Volunteer_Assignment.Delivery_Time,
                Food_Donation.Donation_ID,
                Food_Donation.Food_Name,
                Food_Donation.Quantity,
                Food_Donation.Unit,
                Distribution.People_Served,
                Restaurant.Restaurant_Name,
                Restaurant.Address AS Pickup_Address,
                Restaurant.City AS Pickup_City,
                NGO.NGO_Name,
                NGO.Address AS NGO_Address,
                NGO.City AS NGO_City
            FROM Volunteer_Assignment
            INNER JOIN Food_Donation
                ON Volunteer_Assignment.Donation_ID = Food_Donation.Donation_ID
            INNER JOIN Restaurant
                ON Food_Donation.Restaurant_ID = Restaurant.Restaurant_ID
                LEFT JOIN Distribution
    ON Food_Donation.Donation_ID = Distribution.Donation_ID
    AND Volunteer_Assignment.Volunteer_ID = Distribution.Volunteer_ID
            LEFT JOIN NGO_Request
                ON Food_Donation.Donation_ID = NGO_Request.Donation_ID
                AND NGO_Request.Status = 'Approved'
            LEFT JOIN NGO
                ON NGO_Request.NGO_ID = NGO.NGO_ID
            WHERE Volunteer_Assignment.Volunteer_ID = ?
            ORDER BY Volunteer_Assignment.Assignment_ID DESC
        `;

        connection.query(query, [req.user.volunteerId], (error, results) => {
            if (error) {
                console.log(error);
                return res.status(500).json({
                    message: 'Could not fetch assignments.'
                });
            }

            res.json(results);
        });
    }
);


app.put(
    '/api/volunteer/assignments/:id/status',
    verifyToken,
    verifyRole('volunteer'),
    (req, res) => {
        const { status } = req.body;
        const allowedStatuses = [
            'Assigned',
            'Picked Up',
            'Out for Delivery',
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid assignment status.'
            });
        }

        connection.query(
            `UPDATE Volunteer_Assignment
             SET Status = ?
             WHERE Assignment_ID = ? AND Volunteer_ID = ?`,
            [status, req.params.id, req.user.volunteerId],
            (error, results) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not update assignment.'
                    });
                }

                if (results.affectedRows === 0) {
                    return res.status(404).json({
                        message: 'Assignment not found.'
                    });
                }

                res.json({
                    message: 'Assignment status updated!',
                    status
                });
            }
        );
    }
);


app.get(
    '/api/admin/requests',
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        const query = `
            SELECT
                NGO_Request.Request_ID,
                NGO_Request.Donation_ID,
                NGO_Request.NGO_ID,
                NGO_Request.Requested_Quantity,
                NGO_Request.Request_Date,
                NGO_Request.Status,
                NGO.NGO_Name,
                Food_Donation.Food_Name,
                Food_Donation.Quantity,
                Food_Donation.Unit,
                Restaurant.Restaurant_Name,
Restaurant.City AS Restaurant_City
            FROM NGO_Request
            INNER JOIN NGO
                ON NGO_Request.NGO_ID = NGO.NGO_ID
            INNER JOIN Food_Donation
                ON NGO_Request.Donation_ID = Food_Donation.Donation_ID
            INNER JOIN Restaurant
                ON Food_Donation.Restaurant_ID = Restaurant.Restaurant_ID
            ORDER BY NGO_Request.Request_Date DESC
        `;

        connection.query(query, (error, results) => {
            if (error) {
                console.log(error);
                return res.status(500).json({
                    message: 'Could not fetch requests.'
                });
            }

            res.json(results);
        });
    }
);

app.put(
    '/api/admin/requests/:id/status',
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        const { status } = req.body;

        if (!['Approved', 'Rejected'].includes(status)) {
            return res.status(400).json({
                message: 'Invalid request status.'
            });
        }

       
        connection.query(
            `UPDATE NGO_Request
             SET Status = ?
             WHERE Request_ID = ? AND Status = 'Pending'`,
            [status, req.params.id],
            (error, results) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not update request.'
                    });
                }

                if (results.affectedRows === 0) {
                    return res.status(404).json({
                        message: 'Pending request not found.'
                    });
                }

                res.json({
                    message: 'Request ' + status.toLowerCase() + ' successfully!',
                    status
                });
            }
        );
    }
);



app.post(
    '/api/volunteer/assignments/:id/complete',
    verifyToken,
    verifyRole('volunteer'),
    (req, res) => {
        const {
            quantityDistributed,
            peopleServed,
            distributionLocation
        } = req.body;

        const quantity = Number(quantityDistributed);
        const people = Number(peopleServed);

        if (
            !Number.isFinite(quantity) ||
            quantity <= 0 ||
            !Number.isInteger(people) ||
            people < 0
        ) {
            return res.status(400).json({
                message: 'Enter a valid quantity and people served.'
            });
        }

        connection.query(
            `SELECT
                Volunteer_Assignment.Assignment_ID,
                Volunteer_Assignment.Donation_ID,
                Food_Donation.Quantity,
                NGO_Request.NGO_ID
             FROM Volunteer_Assignment
             INNER JOIN Food_Donation
                ON Volunteer_Assignment.Donation_ID = Food_Donation.Donation_ID
             INNER JOIN NGO_Request
                ON Food_Donation.Donation_ID = NGO_Request.Donation_ID
             WHERE Volunteer_Assignment.Assignment_ID = ?
               AND Volunteer_Assignment.Volunteer_ID = ?
               AND Volunteer_Assignment.Status = 'Out for Delivery'
               AND NGO_Request.Status = 'Approved'
             LIMIT 1`,
            [req.params.id, req.user.volunteerId],
            (error, results) => {
                if (error) {
                    console.log(error);
                    return res.status(500).json({
                        message: 'Could not verify assignment.'
                    });
                }

                if (results.length === 0) {
                    return res.status(404).json({
                        message: 'Eligible assignment not found.'
                    });
                }

                const assignment = results[0];

                if (quantity > Number(assignment.Quantity)) {
                    return res.status(400).json({
                        message: 'Distributed quantity cannot exceed donated quantity.'
                    });
                }

                connection.getConnection((connectionError, dbConnection) => {
    if (connectionError) {
        console.log('DATABASE CONNECTION ERROR:', connectionError);
        return res.status(500).json({
            message: 'Could not start distribution.'
        });
    }

    dbConnection.beginTransaction((error) => {
        if (error) {
            dbConnection.release();
            return res.status(500).json({
                message: 'Could not start distribution.'
            });
        }

        dbConnection.query(
            `INSERT INTO Distribution
             (Donation_ID, NGO_ID, Volunteer_ID,
              Quantity_Distributed, People_Served,
              Distribution_Location)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                assignment.Donation_ID,
                assignment.NGO_ID,
                req.user.volunteerId,
                quantity,
                people,
                distributionLocation || null
            ],
            (error) => {
                if (error) {
                    return dbConnection.rollback(() => {
                        console.log(error);
                        dbConnection.release();
                        res.status(500).json({
                            message: 'Could not save distribution.'
                        });
                    });
                }

                dbConnection.query(
                    `UPDATE Volunteer_Assignment
                     SET Status = 'Completed',
                         Delivery_Time = NOW()
                     WHERE Assignment_ID = ?
                       AND Volunteer_ID = ?`,
                    [req.params.id, req.user.volunteerId],
                    (error) => {
                        if (error) {
                            return dbConnection.rollback(() => {
                                console.log(error);
                                dbConnection.release();
                                res.status(500).json({
                                    message: 'Could not complete assignment.'
                                });
                            });
                        }

                        dbConnection.query(
                            `UPDATE Food_Donation
                             SET Status = 'Delivered'
                             WHERE Donation_ID = ?`,
                            [assignment.Donation_ID],
                            (error) => {
                                if (error) {
                                    return dbConnection.rollback(() => {
                                        console.log(error);
                                        dbConnection.release();
                                        res.status(500).json({
                                            message: 'Could not update donation.'
                                        });
                                    });
                                }

                                dbConnection.query(
                                    `UPDATE Volunteer
                                     SET Availability_Status = CASE
                                         WHEN EXISTS (
                                             SELECT 1
                                             FROM Volunteer_Assignment
                                             WHERE Volunteer_ID = ?
                                               AND Status IN ('Assigned', 'Picked Up', 'Out for Delivery')
                                         )
                                         THEN 'Assigned'
                                         ELSE 'Available'
                                     END
                                     WHERE Volunteer_ID = ?`,
                                    [
                                        req.user.volunteerId,
                                        req.user.volunteerId
                                    ],
                                    (error) => {
                                        if (error) {
                                            return dbConnection.rollback(() => {
                                                console.log(error);
                                                dbConnection.release();
                                                res.status(500).json({
                                                    message: 'Could not update volunteer availability.'
                                                });
                                            });
                                        }

                                        dbConnection.commit((error) => {
                                            if (error) {
                                                return dbConnection.rollback(() => {
                                                    dbConnection.release();
                                                    res.status(500).json({
                                                        message: 'Could not save completion.'
                                                    });
                                                });
                                            }

                                            dbConnection.release();

                                            res.json({
                                                message: 'Delivery completed and distribution recorded!'
                                            });
                                        });
                                    }
                                );
                            }
                        );
                    }
                );
            }
        );
    });
});
            }
        );
    }
);

    

 app.post(
    '/api/admin/assignments',
    (req, res, next) => {
        
        next();
    },
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        const { requestId, volunteerId } = req.body;

        if (!requestId || !volunteerId) {
            return res.status(400).json({
                message: 'Request and volunteer are required.'
            });
        }

        connection.query(
            `SELECT
    NGO_Request.Donation_ID,
    NGO_Request.NGO_ID,
    NGO_Request.Status,
    Restaurant.City AS Restaurant_City
FROM NGO_Request
JOIN Food_Donation
    ON NGO_Request.Donation_ID = Food_Donation.Donation_ID
JOIN Restaurant
    ON Food_Donation.Restaurant_ID = Restaurant.Restaurant_ID
WHERE NGO_Request.Request_ID = ?
AND NGO_Request.Status = 'Approved'`,
            [requestId],
            (error, requests) => {
                if (error) {
                    return res.status(500).json({ message: 'Could not check request.' });
                }

                if (requests.length === 0) {
                    return res.status(400).json({ message: 'Approve the NGO request first.' });
                }

                const donationId = requests[0].Donation_ID;

                connection.query(
                    `SELECT Volunteer_ID, City
FROM Volunteer
WHERE Volunteer_ID = ?
AND Availability_Status = 'Available'`,
                    [volunteerId],
                    (error, volunteers) => {
                        if (error) {
                            return res.status(500).json({ message: 'Could not check volunteer.' });
                        }

                        if (volunteers.length === 0) {
                            return res.status(400).json({ message: 'Volunteer is not available.' });
                        }
                        
                        if (!requests[0].Restaurant_City || !volunteers[0].City) {
    return res.status(400).json({
        message: 'Restaurant or volunteer city is missing.'
    });
}

if (
    requests[0].Restaurant_City.trim().toLowerCase() !==
    volunteers[0].City.trim().toLowerCase()
) {
    return res.status(400).json({
        message: 'Volunteer must belong to the same city as the restaurant.'
    });
}

                        connection.query(
                            `SELECT Assignment_ID
                             FROM Volunteer_Assignment
                             WHERE Donation_ID = ?`,
                            [donationId],
                            (error, existing) => {
                                if (error) {
                                    return res.status(500).json({ message: 'Could not check assignment.' });
                                }

                                if (existing.length > 0) {
                                    return res.status(400).json({ message: 'This donation is already assigned.' });
                                }

                                connection.query(
                                    `INSERT INTO Volunteer_Assignment
                                     (Donation_ID, Volunteer_ID, Status)
                                     VALUES (?, ?, 'Assigned')`,
                                    [donationId, volunteerId],
                                    (error) => {
                                        if (error) {
                                            return res.status(500).json({ message: 'Could not assign volunteer.' });
                                        }

                                        connection.query(
                                            `UPDATE Volunteer
                                             SET Availability_Status = 'Assigned'
                                             WHERE Volunteer_ID = ?`,
                                            [volunteerId]
                                        );

                                        res.json({ message: 'Volunteer assigned successfully!' });
                                    }
                                );
                            }
                        );
                    }
                );
            }
        );
    }
);

const assignmentRoute = app.router.stack.find(
    layer => layer.route &&
    layer.route.path === '/api/admin/assignments'
);



app.get(
    '/api/admin/volunteers',
    verifyToken,
    verifyRole('admin'),
    (req, res) => {
        connection.query(
            `SELECT Volunteer_ID, Volunteer_Name,City
             FROM Volunteer
             WHERE Availability_Status = 'Available'`,
            (error, results) => {
                if (error) {
                    return res.status(500).json({
                        message: 'Could not fetch volunteers.'
                    });
                }

                res.json(results);
            }
        );
    }
);



 // Save feedback to database
app.post('/api/feedback', (req, res) => {
    const { name, email, role, rating, message } = req.body;

    const numericRating = Number(rating);

    if (
        !name?.trim() ||
        !email?.trim() ||
        !role?.trim() ||
        !message?.trim() ||
        !Number.isInteger(numericRating) ||
        numericRating < 1 ||
        numericRating > 5
    ) {
        return res.status(400).json({
            message: 'Please fill in all fields with valid details.'
        });
    }

    connection.query(
        `INSERT INTO Feedback (Name, Email, Role, Rating, Message)
         VALUES (?, ?, ?, ?, ?)`,
        [
            name.trim(),
            email.trim(),
            role.trim(),
            numericRating,
            message.trim()
        ],
        (error, result) => {
            if (error) {
                console.log('FEEDBACK ERROR:', error);

                return res.status(500).json({
                    message: 'Could not save feedback.'
                });
            }

            res.status(201).json({
                message: 'Thank you! Your feedback has been submitted successfully.',
                feedbackId: result.insertId
            });
        }
    );
});



// Start server
module.exports = app;

if (require.main === module) {
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}