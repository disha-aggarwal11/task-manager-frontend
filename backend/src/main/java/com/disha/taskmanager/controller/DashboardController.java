package com.disha.taskmanager.controller;

import com.disha.taskmanager.dto.DashboardResponse;
import com.disha.taskmanager.service.TaskService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DashboardController {

    private final TaskService taskService;

    public DashboardController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping("/dashboard")
    public DashboardResponse dashboard() {

        return taskService.getDashboard();
    }
}
