using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ProjectIcarus.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddColumnsTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SuperColumns",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Width = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "1fr"),
                    Order = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SuperColumns", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SubColumns",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false),
                    Label = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "text"),
                    Required = table.Column<bool>(type: "bit", nullable: false),
                    OptionsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Order = table.Column<int>(type: "int", nullable: false),
                    SuperColumnId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SubColumns", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SubColumns_SuperColumns_SuperColumnId",
                        column: x => x.SuperColumnId,
                        principalTable: "SuperColumns",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SubColumns_SuperColumnId",
                table: "SubColumns",
                column: "SuperColumnId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SubColumns");

            migrationBuilder.DropTable(
                name: "SuperColumns");
        }
    }
}
