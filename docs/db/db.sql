-- Creation of the complete database
CREATE DATABASE payment_system;
USE payment_system;

-- Platforms Table (with ENUM)
CREATE TABLE platforms (
    platform_id INT AUTO_INCREMENT PRIMARY KEY,
    platform_name ENUM('Nequi', 'Daviplata') NOT NULL,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Customers Table with complete validation
CREATE TABLE customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    identification_number VARCHAR(20) NOT NULL UNIQUE,
    customer_name VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(100) NOT NULL,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_email_format CHECK (email LIKE '%_@__%.__%')
);

-- Invoices Table (complete structure)
CREATE TABLE invoices (
    invoice_id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(20) NOT NULL UNIQUE,
    billing_period VARCHAR(10) NOT NULL,
    billed_amount DECIMAL(12, 2) NOT NULL,
    customer_id INT NOT NULL,
    creation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

-- Transaction Status Table (with ENUM)
CREATE TABLE transaction_status (
    status_id INT AUTO_INCREMENT PRIMARY KEY,
    status_name ENUM('Pending', 'Completed', 'Failed') NOT NULL,
    description VARCHAR(100)
);

-- Transaction Types Table (with ENUM)
CREATE TABLE transaction_types (
    type_id INT AUTO_INCREMENT PRIMARY KEY,
    type_name ENUM('Invoice Payment') NOT NULL,
    description VARCHAR(100)
);

-- Transactions Table (complete structure)
CREATE TABLE transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_code VARCHAR(20) NOT NULL UNIQUE,
    transaction_datetime DATETIME NOT NULL,
    transaction_amount DECIMAL(12, 2) NOT NULL,
    amount_paid DECIMAL(12, 2) NOT NULL,
    invoice_id INT NOT NULL,
    platform_id INT NOT NULL,
    status_id INT NOT NULL,
    type_id INT NOT NULL,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id),
    FOREIGN KEY (platform_id) REFERENCES platforms(platform_id),
    FOREIGN KEY (status_id) REFERENCES transaction_status(status_id),
    FOREIGN KEY (type_id) REFERENCES transaction_types(type_id)
);

-- Function for robust email validation
DELIMITER //
CREATE FUNCTION fn_validate_email(email VARCHAR(100)) 
RETURNS BOOLEAN
DETERMINISTIC
BEGIN
    RETURN email REGEXP '^[a-zA-Z0-9][a-zA-Z0-9._-]*@[a-zA-Z0-9][a-zA-Z0-9._-]*\\.[a-zA-Z]{2,}$';
END //
DELIMITER ;

-- Triggers for email validation
DELIMITER //
CREATE TRIGGER trg_validate_email_insert
BEFORE INSERT ON customers
FOR EACH ROW
BEGIN
    IF NOT fn_validate_email(NEW.email) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid email: must follow the format user@domain.ext';
    END IF;
END //
DELIMITER ;

DELIMITER //
CREATE TRIGGER trg_validate_email_update
BEFORE UPDATE ON customers
FOR EACH ROW
BEGIN
    IF NOT fn_validate_email(NEW.email) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid email: must follow the format user@domain.ext';
    END IF;
END //
DELIMITER ;

-- Indexes for optimization
CREATE INDEX idx_customer_ident ON customers(identification_number);
CREATE INDEX idx_invoice_num ON invoices(invoice_number);
CREATE INDEX idx_transaction_code ON transactions(transaction_code);
CREATE INDEX idx_transaction_date ON transactions(transaction_datetime);
CREATE INDEX idx_transaction_status ON transactions(status_id);