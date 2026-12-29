using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
namespace Flight_backend.Models
{
    public class Payment
    {
        [Key]
        public int PaymentId { get; set; }

        [Required]
        public int BookingId { get; set; }

        [Required]
        [MaxLength(100)]
        public string RazorpayOrderId { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? RazorpayPaymentId { get; set; }

        [Required]
        [Column(TypeName = "decimal(18,2)")]
        public decimal Amount { get; set; }

        [Required]
        [MaxLength(10)]
        public string Currency { get; set; } = "INR";

        [Required]
        [MaxLength(20)]
        public string PaymentStatus { get; set; } = "Pending";

        [MaxLength(50)]
        public string? PaymentMethod { get; set; }

        [Required]
        [Column(TypeName = "datetime2")]
        public DateTime PaymentDate { get; set; } = DateTime.UtcNow;
    }
}
