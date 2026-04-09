pipeline {
    agent any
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