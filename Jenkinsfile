pipeline {
    agent any

    stages {

        stage('Checkout') {
            steps {
                git branch: 'feature/gui-jwt',
                    url: 'https://github.com/ShaiqMohd/Cloud-task-service.git'
            }
        }

        stage('Build and Deploy') {
            steps {
                withCredentials([
                    string(credentialsId: 'db-password', variable: 'DB_PASSWORD'),
                    string(credentialsId: 'jwt-secret', variable: 'JWT_SECRET')
                ]) {
                    sh 'docker compose config --quiet'
                    sh 'docker compose build'
                    sh 'docker compose up -d --remove-orphans'
                }
            }
        }

        stage('Verify Deployment') {
            steps {
                sh 'docker ps'

                sh '''
                    curl --fail --retry 10 --retry-delay 3 \
                    http://localhost:8082/health
                '''
            }
        }
    }

    post {
        success {
            echo 'Cloud Task Service deployed successfully!'
        }

        failure {
            echo 'Deployment failed. Check the Jenkins console output.'
        }
    }
}