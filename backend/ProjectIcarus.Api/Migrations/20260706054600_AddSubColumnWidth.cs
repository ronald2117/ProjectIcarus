using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProjectIcarus.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddSubColumnWidth : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Width",
                table: "SubColumns",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Width",
                table: "SubColumns");
        }
    }
}
