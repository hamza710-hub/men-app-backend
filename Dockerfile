# Use a slim Node image to keep it fast
FROM node:18-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy only package files first (this makes builds faster)
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of your backend code
COPY . .

# Match this to whatever port your server.js/app.js uses (usually 5000 or 8000)
EXPOSE 5000

# The command to start your app
CMD ["npm", "start"]