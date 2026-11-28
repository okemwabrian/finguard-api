package com.finguard.finguard_api.publictools;

import com.finguard.finguard_api.publictools.dto.PrequalifyRequest;
import com.finguard.finguard_api.publictools.dto.PrequalifyResponse;
import com.finguard.finguard_api.publictools.dto.SimulateLoanRequest;
import com.finguard.finguard_api.publictools.dto.SimulateLoanResponse;
import com.finguard.finguard_api.publictools.service.PublicLoanToolsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
public class PublicLoanToolsController {

    private final PublicLoanToolsService service;

    @PostMapping("/simulate-loan")
    public ResponseEntity<SimulateLoanResponse> simulateLoan(@Valid @RequestBody SimulateLoanRequest request) {
        return ResponseEntity.ok(service.simulate(request));
    }

    @PostMapping("/prequalify")
    public ResponseEntity<PrequalifyResponse> prequalify(@Valid @RequestBody PrequalifyRequest request) {
        return ResponseEntity.ok(service.prequalify(request));
    }
}
