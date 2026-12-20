# Build stage
FROM golang:1.25.7-alpine AS builder

WORKDIR /app

# Copy dependency files
COPY go.mod go.sum ./

RUN go mod download

# Copy application source
COPY . .

# Build Go application
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o main .

# Runtime stage
FROM alpine:3.21

WORKDIR /app

# Install certificates
RUN apk --no-cache add ca-certificates

# Copy compiled application
COPY --from=builder /app/main .

# Copy frontend files
COPY --from=builder /app/web ./web

EXPOSE 8082

CMD ["./main"]