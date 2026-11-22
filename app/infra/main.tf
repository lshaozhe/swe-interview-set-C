# INTERVIEWER-ANNOTATION-START
# [CL-01 · T1 · security] One security group, open to the world on every TCP port, is used by both the load balancer and the tasks.
#     Look near: cidr_blocks = ["0.0.0.0/0"]
# [CL-02 · T1 · security] Tasks run in public subnets with public IPs.
#     Look near: assign_public_ip = true
# [CL-03 · T1 · security] The task role (also used as the execution role) can do anything on every resource.
#     Look near: Action   = "*"
# [CL-05 · T2 · security] Only an HTTP listener exists: no TLS and no redirect, while the session cookie is not marked Secure (and must be, since it is SameSite=None).
#     Look near: port              = 80
# [CL-06 · T2 · observability] The task definition has no log configuration, so container output is lost when tasks are replaced; there are no alarms, dashboards or tracing.
#     Look near: portMappings = [{ containerPort = 3001 }]
# [CL-07 · T2 · reliability] Health check runs every 5 seconds against an endpoint that queries the database: a database blip marks every task unhealthy and the load balancer stops routing to all of them; liveness and readiness are conflated.
#     Look near: interval            = 5
# [CL-08 · T3 · reliability] The ALB closes idle connections after 60 seconds but the Socket.IO server pings every 120 seconds, so idle websockets are dropped and reconnect in a loop; there is no stickiness for the polling transport.
#     Look near: idle_timeout       = 60
# [CL-09 · T3 · reliability] Three tasks with in-memory state and no autoscaling or deployment strategy: a deploy replaces every task and drops every websocket at once, and all clients reconnect together.
#     Look near: desired_count   = 3
# [DSO-07 · T2 · security] Production secret has a default in code and is passed as a plain environment variable in the task definition (and so lives in Terraform state and the AWS console).
#     Look near: default = "coboard-prod-session-secret"
# INTERVIEWER-ANNOTATION-END
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = "ap-southeast-1"
}

variable "session_secret" {
  type    = string
  default = "coboard-prod-session-secret"
}

data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "all" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

resource "aws_security_group" "app" {
  name   = "coboard-app"
  vpc_id = data.aws_vpc.default.id

  ingress {
    from_port   = 0
    to_port     = 65535
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_lb" "app" {
  name               = "coboard"
  load_balancer_type = "application"
  subnets            = data.aws_subnets.all.ids
  security_groups    = [aws_security_group.app.id]
  idle_timeout       = 60
}

resource "aws_lb_target_group" "app" {
  name        = "coboard"
  port        = 3001
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = data.aws_vpc.default.id

  health_check {
    path                = "/api/health"
    interval            = 5
    timeout             = 4
    healthy_threshold   = 2
    unhealthy_threshold = 2
  }
}

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.app.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app.arn
  }
}

resource "aws_iam_role" "task" {
  name = "coboard-task"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "task" {
  name = "coboard-task"
  role = aws_iam_role.task.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "*"
      Resource = "*"
    }]
  })
}

resource "aws_ecs_cluster" "main" {
  name = "coboard"
}

resource "aws_ecs_task_definition" "app" {
  family                   = "coboard"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 256
  memory                   = 512
  execution_role_arn       = aws_iam_role.task.arn
  task_role_arn            = aws_iam_role.task.arn

  container_definitions = jsonencode([{
    name         = "app"
    image        = "123456789012.dkr.ecr.ap-southeast-1.amazonaws.com/coboard:latest"
    essential    = true
    portMappings = [{ containerPort = 3001 }]
    environment = [
      { name = "NODE_ENV", value = "production" },
      { name = "SESSION_SECRET", value = var.session_secret }
    ]
  }])
}

resource "aws_ecs_service" "app" {
  name            = "coboard"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.app.arn
  desired_count   = 3
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = data.aws_subnets.all.ids
    security_groups  = [aws_security_group.app.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.app.arn
    container_name   = "app"
    container_port   = 3001
  }
}
