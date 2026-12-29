
using Flight_backend.DTOs;
using Flight_backend.DTOs.Payment;
using Flight_backend.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Flight_backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class PaymentController : ControllerBase
    {
        private readonly IPaymentService _paymentService;

        public PaymentController(IPaymentService paymentService)
        {
            _paymentService = paymentService;
        }

        // POST: api/Payment/create-order
        [HttpPost("create-order")]
        public async Task<IActionResult> CreateOrder(
            [FromBody] CreatePaymentOrderRequestDto request)
        {
            try
            {
                int userId = GetAuthenticatedUserId();

                var result = await _paymentService.CreateOrderAsync(
                    userId, request);

                return Ok(
                    ApiResponse<CreatePaymentOrderResponseDto>.SuccessResponse(
                        "Payment order created successfully.",
                        result
                    )
                );
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(
                    ApiResponse<CreatePaymentOrderResponseDto>.ErrorResponse(
                        "Unauthorized.",
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(
                    ApiResponse<CreatePaymentOrderResponseDto>.ErrorResponse(
                        ex.Message,
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(
                    ApiResponse<CreatePaymentOrderResponseDto>.ErrorResponse(
                        ex.Message,
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (Exception)
            {
                return StatusCode(
                    StatusCodes.Status500InternalServerError,
                    ApiResponse<CreatePaymentOrderResponseDto>.ErrorResponse(
                        "An unexpected error occurred while creating the payment order."
                    )
                );
            }
        }

        // POST: api/Payment/verify
        [HttpPost("verify")]
        public async Task<IActionResult> VerifyPayment(
            [FromBody] VerifyPaymentRequestDto request)
        {
            try
            {
                int userId = GetAuthenticatedUserId();

                var result = await _paymentService.VerifyPaymentAsync(
                    userId, request);

                return Ok(
                    ApiResponse<VerifyPaymentResponseDto>.SuccessResponse(
                        "Payment verified successfully.",
                        result
                    )
                );
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(
                    ApiResponse<VerifyPaymentResponseDto>.ErrorResponse(
                        "Unauthorized.",
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(
                    ApiResponse<VerifyPaymentResponseDto>.ErrorResponse(
                        ex.Message,
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(
                    ApiResponse<VerifyPaymentResponseDto>.ErrorResponse(
                        ex.Message,
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (Exception)
            {
                return StatusCode(
                    StatusCodes.Status500InternalServerError,
                    ApiResponse<VerifyPaymentResponseDto>.ErrorResponse(
                        "An unexpected error occurred while verifying the payment."
                    )
                );
            }
        }

        // POST: api/Payment/fail/{bookingId}
        [HttpPost("fail/{bookingId:int}")]
        public async Task<IActionResult> MarkPaymentFailed(int bookingId)
        {
            try
            {
                int userId = GetAuthenticatedUserId();

                var result = await _paymentService.MarkPaymentFailedAsync(
                    userId, bookingId);

                return Ok(
                    ApiResponse<PaymentStatusDto>.SuccessResponse(
                        "Payment failure processed successfully.",
                        result
                    )
                );
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(
                    ApiResponse<PaymentStatusDto>.ErrorResponse(
                        "Unauthorized.",
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(
                    ApiResponse<PaymentStatusDto>.ErrorResponse(
                        ex.Message,
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(
                    ApiResponse<PaymentStatusDto>.ErrorResponse(
                        ex.Message,
                        new List<string> { ex.Message }
                    )
                );
            }
            catch (Exception)
            {
                return StatusCode(
                    StatusCodes.Status500InternalServerError,
                    ApiResponse<PaymentStatusDto>.ErrorResponse(
                        "An unexpected error occurred while processing payment failure."
                    )
                );
            }
        }

        // Gets the authenticated user's ID from JWT claims.
        private int GetAuthenticatedUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim.Value, out int userId))
            {
                throw new UnauthorizedAccessException(
                    "Valid user ID was not found in the authentication token."
                );
            }

            return userId;
        }
    }
}
