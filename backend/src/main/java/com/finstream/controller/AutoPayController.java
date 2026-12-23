package com.finstream.controller;
import com.finstream.dto.*;
import com.finstream.service.AutoPayService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController @RequestMapping("/api/v1/autopay")
public class AutoPayController {
 private final AutoPayService service;
 public AutoPayController(AutoPayService s){service=s;}
 @GetMapping public List<AutoPayResponse> list(Authentication a){return service.list(a.getName());}
 @PostMapping public AutoPayResponse create(Authentication a,@Valid @RequestBody AutoPayRequest r){return service.create(a.getName(),r);}
 @DeleteMapping("/{id}") public AutoPayResponse cancel(Authentication a,@PathVariable UUID id){return service.cancel(a.getName(),id);}
}
