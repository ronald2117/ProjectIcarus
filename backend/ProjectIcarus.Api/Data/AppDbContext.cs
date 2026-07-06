using Microsoft.EntityFrameworkCore;
using ProjectIcarus.Api.Models;

namespace ProjectIcarus.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users { get; set; } = null!;
    public DbSet<Bird> Birds { get; set; } = null!;
    public DbSet<SuperColumn> SuperColumns { get; set; } = null!;
    public DbSet<SubColumn> SubColumns { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Username).IsUnique();
            entity.HasIndex(e => e.Email).IsUnique();
            entity.Property(e => e.Username).IsRequired().HasMaxLength(50);
            entity.Property(e => e.Email).IsRequired().HasMaxLength(100);
            entity.Property(e => e.PasswordHash).IsRequired();
        });

        modelBuilder.Entity<Bird>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Data).IsRequired().HasColumnType("nvarchar(max)");
        });

        // SuperColumn — user-assigned IDs (no SQL Server IDENTITY column)
        modelBuilder.Entity<SuperColumn>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedNever();
            entity.Property(e => e.Title).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Width).HasMaxLength(20).HasDefaultValue("1fr");
            entity.HasMany(e => e.SubColumns)
                  .WithOne(e => e.SuperColumn)
                  .HasForeignKey(e => e.SuperColumnId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // SubColumn — user-assigned IDs (no SQL Server IDENTITY column)
        modelBuilder.Entity<SubColumn>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedNever();
            entity.Property(e => e.Label).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Type).HasMaxLength(20).HasDefaultValue("text");
            entity.Property(e => e.OptionsJson).HasColumnType("nvarchar(max)");
        });
    }
}
