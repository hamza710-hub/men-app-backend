pipeline {
    agent any

    environment {
        // This pulls the secret from Jenkins and makes it an environment variable
        MONGO_URI = credentials('MONGO_URI')
    }
    
    stages {
        stage('Clean & Build') {
            steps {
                // Building the image specifically for the backend
                sh 'docker compose build backend'
            }
        }
        stage('Deploy') {
            steps {
                // Restarting only the backend service
                sh 'docker compose up -d backend'
            }
        }
    }
}
