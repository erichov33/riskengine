const fs = require('fs');
const path = require('path');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

class Logger {
  constructor() {
    this.logFile = path.join(logsDir, 'app.log');
    this.errorFile = path.join(logsDir, 'error.log');
  }

  formatMessage(level, message) {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  }

  writeToFile(filename, message) {
    try {
      fs.appendFileSync(filename, message + '\n');
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  log(level, message) {
    const formattedMessage = this.formatMessage(level, message);
    
    // Always log to console
    console.log(formattedMessage);
    
    // Write to file in production
    if (process.env.NODE_ENV === 'production') {
      this.writeToFile(this.logFile, formattedMessage);
      
      // Also write errors to separate error file
      if (level === 'error') {
        this.writeToFile(this.errorFile, formattedMessage);
      }
    }
  }

  info(message) {
    this.log('info', message);
  }

  warn(message) {
    this.log('warn', message);
  }

  error(message) {
    this.log('error', message);
  }

  debug(message) {
    if (process.env.NODE_ENV === 'development') {
      this.log('debug', message);
    }
  }
}

module.exports = new Logger();